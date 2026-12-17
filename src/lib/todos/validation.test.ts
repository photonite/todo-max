import { translatorFor } from "@/i18n/translate";
import { describe, expect, test } from "vitest";
import { validateTodo } from "./validation";

const check = (over: Partial<Parameters<typeof validateTodo>[0]>) =>
  validateTodo({ title: "book the flights", description: "", dueDate: "", ...over }, translatorFor("en", "errors"));

describe("title", () => {
  test("is trimmed", () => {
    expect(check({ title: "  book  " })).toMatchObject({ ok: true, value: { title: "book" } });
  });
  test.each(["", "   ", "\n\t", "a".repeat(201)])("rejects %j", (title) => {
    expect(check({ title }).ok).toBe(false);
  });
  test("accepts exactly 200 characters, counting emoji once", () => {
    expect(check({ title: "a".repeat(200) }).ok).toBe(true);
    expect(check({ title: "🎉".repeat(200) }).ok).toBe(true);
  });
});

describe("description", () => {
  test.each(["", "   "])("%j is stored as null", (description) => {
    expect(check({ description })).toMatchObject({ ok: true, value: { description: null } });
  });
  test("accepts 2000 characters and rejects 2001", () => {
    expect(check({ description: "a".repeat(2000) }).ok).toBe(true);
    expect(check({ description: "a".repeat(2001) }).ok).toBe(false);
  });
  test("counts a CRLF line break once", () => {
    expect(check({ description: "a".repeat(1998) + "\r\nb" }).ok).toBe(true);
  });
});

describe("due date", () => {
  test("is optional", () => {
    expect(check({})).toMatchObject({ ok: true, value: { due_date: null } });
  });
  test.each(["2026-12-20", "2001-01-01", "2028-02-29"])("accepts %s", (dueDate) => {
    expect(check({ dueDate })).toMatchObject({ ok: true, value: { due_date: dueDate } });
  });
  test.each(["tomorrow", "2026-02-30", "2026-13-01", "2027-02-29", "0000-01-01", "20-12-2026"])(
    "rejects %s",
    (dueDate) => {
      expect(check({ dueDate }).ok).toBe(false);
    },
  );
});

describe("look", () => {
  test("is left out when not given", () => {
    expect(check({})).toEqual({ ok: true, value: { title: "book the flights", description: null, due_date: null } });
  });
  test("is kept when valid", () => {
    expect(check({ color: "pink", paper: "hstripes" })).toMatchObject({ ok: true, value: { color: "pink", paper: "hstripes" } });
  });
  test.each([{ color: "brown" }, { color: "" }, { paper: "papyrus" }])("rejects %j", (over) => {
    expect(check(over).ok).toBe(false);
  });
});
