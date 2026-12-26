import { DETAILS, FORMATS, optionsQuery, type ExportOptions } from "./options";

const KEY = "export-choices";

/** Every detail on, as JSON: what a person gets before they have chosen anything. */
export const DEFAULT_CHOICES: ExportOptions = { format: "json", ...(Object.fromEntries(DETAILS.map((d) => [d, true])) as Record<(typeof DETAILS)[number], boolean>) };

type Store = Pick<Storage, "getItem" | "setItem">;

/** The choices made last time. Anything missing or damaged is as if it was never chosen: this is a convenience, not data. */
export function readChoices(storage: Pick<Store, "getItem"> | undefined): ExportOptions {
  try {
    const saved = JSON.parse(storage?.getItem(KEY) ?? "null") as Partial<Record<string, unknown>> | null;
    if (!saved || typeof saved !== "object") return DEFAULT_CHOICES;
    return {
      format: (FORMATS as readonly unknown[]).includes(saved.format) ? (saved.format as ExportOptions["format"]) : DEFAULT_CHOICES.format,
      ...(Object.fromEntries(DETAILS.map((d) => [d, typeof saved[d] === "boolean" ? saved[d] : true])) as Record<(typeof DETAILS)[number], boolean>),
    };
  } catch {
    return DEFAULT_CHOICES;
  }
}

export function saveChoices(storage: Pick<Store, "setItem"> | undefined, options: ExportOptions) {
  try {
    storage?.setItem(KEY, JSON.stringify(options));
  } catch {
    // Private browsing and full storage both refuse. The choices are simply not remembered.
  }
}

/** The address of the file. The default board has no id, and is asked for as "default". A card opened from a shared board is asked for as that board shows it. */
export const exportUrl = (scope: "card" | "board" | "all", id: string | null, options: ExportOptions, board: string | null = null) =>
  `/api/export/${scope === "all" ? "all" : `${scope}/${id ?? "default"}`}?${optionsQuery(options)}${board ? `&board=${board}` : ""}`;

/** The browser's storage, or nothing where it is blocked: even looking it up can throw. */
export function browserStorage(): Store | undefined {
  try {
    return localStorage;
  } catch {
    return undefined;
  }
}

/** The name the server gave the file, in full where it could. */
export function fileNameFrom(disposition: string | null, fallback: string): string {
  const full = /filename\*=UTF-8''([^;]+)/i.exec(disposition ?? "")?.[1];
  if (full) {
    try {
      return decodeURIComponent(full);
    } catch {
      // Falls through to the plain name.
    }
  }
  return /filename="([^"]*)"/i.exec(disposition ?? "")?.[1] || fallback;
}

export type Outcome = "done" | "gone" | "tooLarge" | "failed";

/**
 * Asks for the file and, only when all of it has arrived, hands it over to be saved. A request that fails part of the way saves
 * nothing, so there is never a file that looks whole and is not.
 */
export async function runExport(url: string, fallbackName: string, save: (blob: Blob, name: string) => void, ask: typeof fetch = fetch): Promise<Outcome> {
  try {
    const response = await ask(url, { credentials: "same-origin" });
    if (response.status === 404) return "gone";
    if (response.status === 413) return "tooLarge";
    if (!response.ok) return "failed";
    const blob = await response.blob();
    save(blob, fileNameFrom(response.headers.get("Content-Disposition"), fallbackName));
    return "done";
  } catch {
    return "failed";
  }
}

/** Puts a file on the person's device by way of a link that is made and followed at once. */
export function saveFile(blob: Blob, name: string) {
  const href = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = href;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}
