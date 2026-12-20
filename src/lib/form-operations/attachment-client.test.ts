import { afterEach, expect, test, vi } from "vitest";
import { attachmentDraft, saveAttachment, type AttachmentDraft } from "./attachment-client";

const draft: AttachmentDraft = {
  kind: "attachment", todo: "c0762fba-56b4-4f4f-9ada-ae9915650cf0", name: "Reference", url: "https://example.test/a",
};
const errors = { authentication: "sign in", rejected: "rejected" };

afterEach(() => vi.unstubAllGlobals());

test("recovers both attachment fields", () => {
  expect(attachmentDraft(draft)).toEqual(draft);
  expect(attachmentDraft({ ...draft, todo: "invalid" })).toBeNull();
});

test("sends an attachment independently and retains validation failures", async () => {
  const fetch = vi.fn().mockResolvedValue(Response.json({ error: "Invalid URL" }));
  vi.stubGlobal("fetch", fetch);
  expect(await saveAttachment(draft, "token", "en", errors)).toEqual({ status: "failed", error: "Invalid URL" });
  expect(fetch.mock.calls[0][1].body.get("name")).toBe("Reference");
  expect(fetch.mock.calls[0][1].body.get("address")).toBe("https://example.test/a");
  expect(fetch.mock.calls[0][1].credentials).toBe("same-origin");
});
