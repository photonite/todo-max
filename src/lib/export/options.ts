export const FORMATS = ["json", "markdown"] as const;
export type Format = (typeof FORMATS)[number];

/** The details a person can leave out, by the name they have in the query string. Every one is on unless the query says 0. */
export const DETAILS = ["comments", "activity", "people", "attachments", "arrangement", "subcards", "shared"] as const;
export type Detail = (typeof DETAILS)[number];

export type ExportOptions = { format: Format } & Record<Detail, boolean>;

export type ParsedOptions = { ok: true; options: ExportOptions } | { ok: false; error: string };

/** What the query asks for. Nothing unknown is guessed at: a value that is not understood refuses the whole request. */
export function parseOptions(params: URLSearchParams): ParsedOptions {
  const format = params.get("format") ?? "json";
  if (!(FORMATS as readonly string[]).includes(format)) return { ok: false, error: "Unknown format" };
  const options = { format } as ExportOptions;
  for (const name of DETAILS) {
    const value = params.get(name);
    if (value !== null && value !== "0" && value !== "1") return { ok: false, error: `Invalid ${name}` };
    options[name] = value !== "0";
  }
  // Text cannot hold how a card is arranged: asking for it is a mistake, leaving it out is not.
  if (format === "markdown") {
    if (params.get("arrangement") === "1") return { ok: false, error: "Arrangement is not part of Markdown" };
    options.arrangement = false;
  }
  return { ok: true, options };
}

/** The same choices as a query string, for the panel. */
export function optionsQuery(options: ExportOptions): string {
  const params = new URLSearchParams({ format: options.format });
  for (const name of DETAILS) if (name !== "arrangement" || options.format === "json") params.set(name, options[name] ? "1" : "0");
  return params.toString();
}
