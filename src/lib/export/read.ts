/** More rows than this are refused, not read: nothing is made from part of what a person has. */
const MAX_ROWS = 100_000;

export class ExportTooLarge extends Error {}

type Page = PromiseLike<{ data: unknown[] | null; error: unknown }>;

/**
 * Every row of a list. The database answers a plain read with at most so many rows and does not say there were more, so a long list is
 * read a page at a time, in an order that does not change, until a page comes back empty. The next page starts after the rows that
 * actually came, whatever the most the database was willing to give.
 */
export async function readAll<T>(page: (from: number, to: number) => Page, size = 1000): Promise<T[]> {
  const rows: T[] = [];
  for (;;) {
    const { data, error } = await page(rows.length, rows.length + size - 1);
    if (error) throw new Error("Couldn't read the cards.");
    if (!data?.length) return rows;
    rows.push(...(data as T[]));
    if (rows.length > MAX_ROWS) throw new ExportTooLarge();
  }
}
