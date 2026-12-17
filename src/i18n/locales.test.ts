import { describe, expect, it } from "vitest";
import { directionOf, fromAcceptLanguage, isLocale } from "./locales";

describe("fromAcceptLanguage", () => {
  it("takes the first supported language", () => {
    expect(fromAcceptLanguage("ar-EG,ar;q=0.9,en;q=0.8")).toBe("ar");
    expect(fromAcceptLanguage("es-MX,es;q=0.9")).toBe("es");
  });
  it("skips languages that are not supported", () => {
    expect(fromAcceptLanguage("fr-FR,fr;q=0.9,es;q=0.5")).toBe("es");
  });
  it("respects the weights", () => {
    expect(fromAcceptLanguage("en;q=0.4,ar;q=0.9")).toBe("ar");
  });
  it("falls back to English", () => {
    expect(fromAcceptLanguage("fr-FR")).toBe("en");
    expect(fromAcceptLanguage(null)).toBe("en");
    expect(fromAcceptLanguage("")).toBe("en");
  });
});

describe("locales", () => {
  it("knows the supported ones", () => {
    expect(isLocale("es")).toBe(true);
    expect(isLocale("fr")).toBe(false);
    expect(isLocale(undefined)).toBe(false);
  });
  it("writes Arabic right to left", () => {
    expect(directionOf("ar")).toBe("rtl");
    expect(directionOf("en")).toBe("ltr");
    expect(directionOf("es")).toBe("ltr");
  });
});
