import { describe, expect, test, vi } from "vitest";
import { ExportTooLarge, readAll } from "./read";

/** Pages of a list the way the database gives them: at most `cap` rows to a request, and no word that there are more. */
const pages = (rows: unknown[], cap: number) => vi.fn((from: number, to: number) => Promise.resolve({ data: rows.slice(from, Math.min(to + 1, from + cap)), error: null }));

describe("readAll", () => {
  test("reads a list longer than one answer, in full and in order", async () => {
    const rows = Array.from({ length: 2500 }, (_, i) => i);
    const page = pages(rows, 1000);
    expect(await readAll<number>(page)).toEqual(rows);
    // Three pages and the empty one that says the list is over.
    expect(page).toHaveBeenCalledTimes(4);
  });

  test("goes on after the rows that came when the database gives fewer than were asked for", async () => {
    const rows = Array.from({ length: 1300 }, (_, i) => i);
    expect(await readAll<number>(pages(rows, 500))).toEqual(rows);
  });

  test("a short list is one page and the empty one, and an empty list is empty", async () => {
    expect(await readAll<number>(pages([1, 2, 3], 1000))).toEqual([1, 2, 3]);
    expect(await readAll<number>(pages([], 1000))).toEqual([]);
  });

  test("a failed page is an error, not a shorter list", async () => {
    const page = vi.fn().mockResolvedValueOnce({ data: [1], error: null }).mockResolvedValueOnce({ data: null, error: new Error("boom") });
    await expect(readAll(page, 1)).rejects.toThrow();
  });

  test("a list too long to hold is refused", async () => {
    await expect(readAll<number>(pages(Array.from({ length: 100_001 }, (_, i) => i), 100_001), 100_001)).rejects.toThrow(ExportTooLarge);
  });
});
