import { describe, expect, test } from "vitest";
import { DETAILS, optionsQuery, parseOptions } from "./options";

const parse = (query: string) => parseOptions(new URLSearchParams(query));

describe("parseOptions", () => {
  test("a bare request is JSON with every detail on", () => {
    const result = parse("");
    expect(result).toEqual({ ok: true, options: { format: "json", ...Object.fromEntries(DETAILS.map((d) => [d, true])) } });
  });

  test("0 turns a detail off and leaves the others", () => {
    const result = parse("comments=0&shared=0");
    expect(result.ok && result.options).toMatchObject({ comments: false, shared: false, activity: true, people: true });
  });

  test("an unknown format or value refuses the request", () => {
    expect(parse("format=pdf")).toMatchObject({ ok: false });
    expect(parse("comments=yes")).toMatchObject({ ok: false });
    expect(parse("activity=")).toMatchObject({ ok: false });
  });

  test("Markdown has no arrangement: left out quietly, refused when asked for", () => {
    expect(parse("format=markdown")).toMatchObject({ ok: true, options: { arrangement: false } });
    expect(parse("format=markdown&arrangement=0")).toMatchObject({ ok: true, options: { arrangement: false } });
    expect(parse("format=markdown&arrangement=1")).toMatchObject({ ok: false });
  });

  test("the panel's query reads back the same", () => {
    const first = parse("format=json&comments=0&arrangement=0");
    if (!first.ok) throw new Error("expected options");
    expect(parse(optionsQuery(first.options))).toEqual(first);
    const markdown = parse("format=markdown&people=0");
    if (!markdown.ok) throw new Error("expected options");
    expect(optionsQuery(markdown.options)).not.toContain("arrangement");
    expect(parse(optionsQuery(markdown.options))).toEqual(markdown);
  });
});
