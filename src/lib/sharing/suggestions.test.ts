import { describe, expect, test } from "vitest";
import { matchSuggestions } from "./suggestions";

const s = (email: string, canonical = email.toLowerCase()) => ({ email, canonical });
const all = [s("sara.k@work.com"), s("Sam@home.org"), s("sam.smith@gmail.com", "samsmith@gmail.com")];
const emails = (typed: string) => matchSuggestions(all, typed).map((x) => x.email);

describe("matchSuggestions", () => {
  test("matches inside the address", () => expect(emails("work")).toEqual(["sara.k@work.com"]));
  test("ignores case and keeps the given order", () => expect(emails("SA")).toEqual(all.map((x) => x.email)));
  test("finds a Gmail address typed without its dots", () => expect(emails("samsm")).toEqual(["sam.smith@gmail.com"]));
  test("shows recent addresses when nothing is typed", () => expect(emails("")).toHaveLength(3));
  test("hides an address already filled in exactly", () => expect(emails("sara.k@work.com")).toEqual([]));
  test("returns nothing for a new address", () => expect(emails("new@else.net")).toEqual([]));
  test("is capped", () => expect(matchSuggestions(all, "", 2)).toHaveLength(2));
});
