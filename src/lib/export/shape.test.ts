import { describe, expect, expectTypeOf, test } from "vitest";
import { EXPORT_VERSION, type ExportCard, type ExportFile } from "./shape";

describe("the export shape", () => {
  test("every optional detail may be absent, and what is always there may not", () => {
    // A card with every detail left out is still a card.
    const bare: ExportCard = { id: "a", kind: "note", title: "T", description: null, createdAt: "2026-01-01T00:00:00Z", cards: [] };
    expectTypeOf(bare).toMatchTypeOf<ExportCard>();
    expectTypeOf<ExportCard["comments"]>().toEqualTypeOf<NonNullable<ExportCard["comments"]> | undefined>();
    expectTypeOf<ExportCard["activity"]>().toEqualTypeOf<NonNullable<ExportCard["activity"]> | undefined>();
    expectTypeOf<ExportCard["people"]>().toEqualTypeOf<NonNullable<ExportCard["people"]> | undefined>();
    expectTypeOf<ExportCard["attachments"]>().toEqualTypeOf<NonNullable<ExportCard["attachments"]> | undefined>();
    expectTypeOf<ExportCard["arrangement"]>().toEqualTypeOf<NonNullable<ExportCard["arrangement"]> | undefined>();
    expectTypeOf<ExportCard["title"]>().toEqualTypeOf<string>();
    expectTypeOf<ExportCard["cards"]>().toEqualTypeOf<ExportCard[]>();
    expect("comments" in bare).toBe(false);
  });

  test("a file states the version of its shape", () => {
    expectTypeOf<ExportFile["version"]>().toEqualTypeOf<typeof EXPORT_VERSION>();
    expect(EXPORT_VERSION).toBe(1);
  });
});
