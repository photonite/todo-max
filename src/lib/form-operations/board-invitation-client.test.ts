import { afterEach, expect, test, vi } from "vitest";
import { boardInvitationDraft, saveBoardInvitation, type BoardInvitationDraft } from "./board-invitation-client";

const draft: BoardInvitationDraft = {
  kind: "board-invitation",
  board: "c0762fba-56b4-4f4f-9ada-ae9915650cf0",
  email: "person@example.com",
  shareFirst: "false",
};
const errors = {
  authentication: "sign in", rejected: "rejected", invalid: "invalid", exists: "exists",
  member: "member", undelivered: "withdraw and recreate",
};

afterEach(() => vi.unstubAllGlobals());

test("keeps invitation values for recovery without retaining a token", () => {
  expect(boardInvitationDraft(draft)).toEqual(draft);
  expect(boardInvitationDraft({ ...draft, board: "bad" })).toBeNull();
});

test("drops an undelivered link after departure and explains what happened", async () => {
  const fetch = vi.fn().mockResolvedValue(Response.json({ status: "created", path: "/board-invite/secret", outcome: "failed" }));
  vi.stubGlobal("fetch", fetch);
  const result = await saveBoardInvitation(draft, "access-token", "en", () => false, () => true, errors);
  expect(result).toEqual({ status: "succeeded", value: { sent: false }, notice: "withdraw and recreate" });
  expect(JSON.stringify(result)).not.toContain("secret");
  expect(fetch.mock.calls[0][1].credentials).toBe("same-origin");
});

test("returns the link only while the initiating form remains active", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ status: "created", path: "/board-invite/secret", outcome: "sent" })));
  expect(await saveBoardInvitation(draft, "token", "en", () => true, () => true, errors)).toEqual({
    status: "succeeded", value: { path: "/board-invite/secret", sent: true },
  });
});

test("does not claim a failed mutation response is safe to retry", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ status: "error" })));
  expect(await saveBoardInvitation(draft, "token", "en", () => false, () => true, errors)).toEqual({ status: "unknown" });
});

test("does not send an invitation after an uncertain sharing response", async () => {
  const fetch = vi.fn().mockResolvedValue(new Response(null, { status: 500 }));
  vi.stubGlobal("fetch", fetch);
  expect(await saveBoardInvitation({ ...draft, shareFirst: "true" }, "token", "en", () => true, () => true, errors))
    .toEqual({ status: "unknown" });
  expect(fetch).toHaveBeenCalledTimes(1);
});

test("does not send the second request after an account change", async () => {
  const fetch = vi.fn().mockResolvedValue(Response.json({}));
  vi.stubGlobal("fetch", fetch);
  expect(await saveBoardInvitation({ ...draft, shareFirst: "true" }, "token", "en", () => false, () => false, errors))
    .toEqual({ status: "failed", error: "sign in" });
  expect(fetch).toHaveBeenCalledTimes(1);
});
