import { describe, expect, test } from "vitest";
import { canonicalEmail, matchSuggestions, mergeSuggestions } from "./suggestions";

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

describe("canonicalEmail", () => {
  test.each([
    ["Sam.Smith@Gmail.com", "samsmith@gmail.com"],
    ["sam.smith@googlemail.com", "samsmith@gmail.com"],
    ["Sara.K@work.com", "sara.k@work.com"],
  ])("%s -> %s", (from, to) => expect(canonicalEmail(from)).toBe(to));
});

describe("mergeSuggestions", () => {
  const c = (email: string, name: string | null = null) => ({ email, name });
  const merge = (typed: string, contacts: ReturnType<typeof c>[]) => {
    const r = mergeSuggestions(all, typed, contacts);
    return [r.remembered.map((x) => x.email), r.contacts.map((x) => x.email)];
  };

  test("remembered first, contacts after", () => expect(merge("work", [c("joe@work.org")])).toEqual([["sara.k@work.com"], ["joe@work.org"]]));
  test("an address in both appears once, as remembered", () => expect(merge("work", [c("Sara.K@work.com")])).toEqual([["sara.k@work.com"], []]));
  test("Gmail variants are the same address", () => expect(merge("samsm", [c("samsmith@googlemail.com")])).toEqual([["sam.smith@gmail.com"], []]));
  test("a remembered address matched by name is shown among the remembered", () => expect(merge("karam", [c("sara.k@work.com", "Karam S")])).toEqual([["sara.k@work.com"], []]));
  test("an address found in both Google sources appears once", () => expect(merge("jo", [c("jo@x.test", "Jo"), c("JO@x.test")])).toEqual([[], ["jo@x.test"]]));
  test("an address already filled in exactly is hidden", () => expect(merge("jo@x.test", [c("jo@x.test")])).toEqual([[], []]));
});
