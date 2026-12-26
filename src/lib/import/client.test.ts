import { describe, expect, test, vi } from "vitest";
import { previewImport, runImport } from "./client";

const answer = (status: number, body: unknown) => vi.fn(async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;

describe("asking the server", () => {
  test("a preview asks with ?preview=1 and returns the summary", async () => {
    const ask = answer(200, { summary: { cards: 2, subcards: 1, boards: 0, leftOut: [] } });
    expect(await previewImport("{}", ask)).toEqual({ ok: true, summary: { cards: 2, subcards: 1, boards: 0, leftOut: [] } });
    expect(vi.mocked(ask).mock.calls[0][0]).toBe("/api/import?preview=1");
  });

  test("confirming asks without it and returns where to go", async () => {
    const ask = answer(200, { where: "/b/unsorted" });
    expect(await runImport("{}", ask)).toEqual({ ok: true, where: "/b/unsorted" });
    expect(vi.mocked(ask).mock.calls[0][0]).toBe("/api/import");
  });

  test("a card file is asked to go to a board, to Focus, or (by default) to Unsorted", async () => {
    const ask = answer(200, { where: "/" });
    await runImport("{}", ask, { board: "b-1", shared: false });
    await runImport("{}", ask, { board: "b-2", shared: true });
    await previewImport("{}", ask, "focus");
    expect(vi.mocked(ask).mock.calls.map((c) => c[0])).toEqual(["/api/import?board=b-1", "/api/import?board=b-2&shared=1", "/api/import?preview=1&board=focus"]);
  });

  test("a refused file keeps what the server said was wrong", async () => {
    expect(await previewImport("x", answer(400, { key: "invalid", card: "trip", field: "attachments" }))).toEqual({ ok: false, problem: { key: "invalid", card: "trip", field: "attachments" } });
    expect(await previewImport("x", answer(400, { key: "newerVersion" }))).toEqual({ ok: false, problem: { key: "newerVersion" } });
  });

  test("too many boards, too large, a failed import and no network", async () => {
    expect(await runImport("x", answer(409, { error: "tooManyBoards" }))).toEqual({ ok: false, problem: { key: "tooManyBoards" } });
    expect(await runImport("x", answer(413, { error: "tooLarge" }))).toEqual({ ok: false, problem: { key: "tooLarge" } });
    expect(await runImport("x", answer(500, { error: "failed" }))).toEqual({ ok: false, problem: { key: "failed" } });
    expect(await runImport("x", answer(500, { error: "unknown" }))).toEqual({ ok: false, problem: { key: "unknown" } });
    expect(await runImport("x", answer(401, { error: "authRequired" }))).toEqual({ ok: false, problem: { key: "failed" } });
    expect(await previewImport("x", vi.fn(async () => { throw new TypeError("offline"); }) as unknown as typeof fetch)).toEqual({ ok: false, problem: { key: "network" } });
  });

  test("a confirmation with no answer, or a 5xx the server did not write, may have made the import", async () => {
    const offline = vi.fn(async () => { throw new TypeError("offline"); }) as unknown as typeof fetch;
    const gateway = vi.fn(async () => new Response("<html>Bad gateway</html>", { status: 502 })) as unknown as typeof fetch;
    expect(await runImport("x", offline)).toEqual({ ok: false, problem: { key: "unknown" } });
    expect(await runImport("x", gateway)).toEqual({ ok: false, problem: { key: "unknown" } });
    expect(await runImport("x", answer(500, { error: "failed" }))).toEqual({ ok: false, problem: { key: "failed" } });
    expect(await previewImport("x", gateway)).toEqual({ ok: false, problem: { key: "failed" } });
  });
});
