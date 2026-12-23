import { describe, expect, test, vi } from "vitest";
import { browserStorage, DEFAULT_CHOICES, exportUrl, fileNameFrom, readChoices, runExport, saveChoices } from "./client";

const memory = () => {
  const data = new Map<string, string>();
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
};

describe("remembered choices", () => {
  test("a person who has not chosen gets everything, as JSON", () => {
    expect(readChoices(memory())).toEqual(DEFAULT_CHOICES);
    expect(readChoices(undefined)).toEqual(DEFAULT_CHOICES);
  });

  test("what was chosen last time comes back", () => {
    const store = memory();
    saveChoices(store, { ...DEFAULT_CHOICES, format: "markdown", comments: false, arrangement: false });
    expect(readChoices(store)).toMatchObject({ format: "markdown", comments: false, arrangement: false, activity: true });
  });

  test("damaged storage is as if nothing was chosen, and storage that refuses is not an error", () => {
    expect(readChoices({ getItem: () => "{not json" })).toEqual(DEFAULT_CHOICES);
    expect(readChoices({ getItem: () => JSON.stringify({ format: "pdf", comments: "no" }) })).toEqual(DEFAULT_CHOICES);
    expect(() => saveChoices({ setItem: () => { throw new Error("full"); } }, DEFAULT_CHOICES)).not.toThrow();
  });
});

describe("exportUrl", () => {
  test("asks for a card or a board with the choices, and the default board by name", () => {
    expect(exportUrl("card", "abc", { ...DEFAULT_CHOICES, comments: false })).toBe("/api/export/card/abc?format=json&comments=0&activity=1&people=1&attachments=1&arrangement=1&subcards=1&shared=1");
    expect(exportUrl("board", null, DEFAULT_CHOICES)).toContain("/api/export/board/default?");
  });

  test("a card opened from a shared board says which", () => {
    expect(exportUrl("card", "abc", DEFAULT_CHOICES, "board-1")).toMatch(/&board=board-1$/);
    expect(exportUrl("card", "abc", DEFAULT_CHOICES)).not.toContain("board=");
  });
});

describe("browserStorage", () => {
  test("is nothing where storage is blocked, even looking it up throws", () => {
    vi.stubGlobal("localStorage", undefined);
    Object.defineProperty(globalThis, "localStorage", { configurable: true, get: () => { throw new DOMException("blocked", "SecurityError"); } });
    expect(browserStorage()).toBeUndefined();
    Reflect.deleteProperty(globalThis, "localStorage");
    vi.unstubAllGlobals();
  });
});

describe("fileNameFrom", () => {
  test("prefers the full name, then the plain one, then what it was told to use", () => {
    expect(fileNameFrom(`attachment; filename="Viaje a C_rdoba.json"; filename*=UTF-8''Viaje%20a%20C%C3%B3rdoba.json`, "x")).toBe("Viaje a Córdoba.json");
    expect(fileNameFrom(`attachment; filename="plain.md"`, "x")).toBe("plain.md");
    expect(fileNameFrom(null, "fallback.json")).toBe("fallback.json");
  });
});

describe("runExport", () => {
  const answer = (status: number, body = "{}", headers: Record<string, string> = {}) => vi.fn(async () => new Response(body, { status, headers })) as unknown as typeof fetch;

  test("saves the whole file under the name the server gave it", async () => {
    const save = vi.fn();
    const outcome = await runExport("/x", "fallback.json", save, answer(200, '{"a":1}', { "Content-Disposition": `attachment; filename="trip.json"` }));
    expect(outcome).toBe("done");
    expect(save).toHaveBeenCalledOnce();
    expect(save.mock.calls[0][1]).toBe("trip.json");
    expect(await (save.mock.calls[0][0] as Blob).text()).toBe('{"a":1}');
  });

  test("says what went wrong, and saves nothing", async () => {
    const save = vi.fn();
    expect(await runExport("/x", "f", save, answer(404))).toBe("gone");
    expect(await runExport("/x", "f", save, answer(413))).toBe("tooLarge");
    expect(await runExport("/x", "f", save, answer(500))).toBe("failed");
    expect(await runExport("/x", "f", save, answer(401))).toBe("failed");
    expect(await runExport("/x", "f", save, vi.fn(async () => { throw new TypeError("offline"); }) as unknown as typeof fetch)).toBe("failed");
    expect(save).not.toHaveBeenCalled();
  });

  test("a file that breaks off part of the way saves nothing", async () => {
    const broken = vi.fn(async () => ({ ok: true, status: 200, headers: new Headers(), blob: async () => { throw new TypeError("aborted"); } })) as unknown as typeof fetch;
    const save = vi.fn();
    expect(await runExport("/x", "f", save, broken)).toBe("failed");
    expect(save).not.toHaveBeenCalled();
  });

  test("can be tried again after a failure", async () => {
    const save = vi.fn();
    expect(await runExport("/x", "f.json", save, answer(500))).toBe("failed");
    expect(await runExport("/x", "f.json", save, answer(200))).toBe("done");
    expect(save).toHaveBeenCalledOnce();
  });
});
