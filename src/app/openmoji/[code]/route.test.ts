import { describe, expect, test } from "vitest";
import { GET } from "./route";

describe("OpenMoji assets", () => {
  test("serves colored SVGs with versionable immutable caching", async () => {
    const response = await GET(new Request("http://localhost/openmoji/1F634.svg?v=17-color"), { params: Promise.resolve({ code: "1F634.svg" }) });
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("image/svg+xml");
    expect(response.headers.get("cache-control")).toContain("immutable");
    expect(await response.text()).toContain("#");
  });

  test.each(["not-an-emoji.svg", "../package.json", "1F634"])("rejects unindexed asset %s", async (code) => {
    const response = await GET(new Request("http://localhost/openmoji/invalid"), { params: Promise.resolve({ code }) });
    expect(response.status).toBe(404);
  });
});
