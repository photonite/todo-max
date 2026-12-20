import { afterEach, expect, test, vi } from "vitest";
import { boardSharingChoice, boardSharingOrder, saveBoardSharing, type BoardSharingChoice } from "./board-sharing-client";

const choice: BoardSharingChoice = {
  kind: "board-sharing-choice", board: "c0762fba-56b4-4f4f-9ada-ae9915650cf0", setting: "order", value: "true",
};

afterEach(() => vi.unstubAllGlobals());

test("validates a recoverable sharing choice and orders it per board and setting", () => {
  expect(boardSharingChoice(choice)).toEqual(choice);
  expect(boardSharingChoice({ ...choice, value: "yes" })).toBeNull();
  expect(boardSharingOrder(choice)).not.toBe(boardSharingOrder({ ...choice, setting: "styling" }));
});

test("reports a rejected sharing choice so it can be retried", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 403 })));
  expect(await saveBoardSharing(choice, "token", "en", { authentication: "sign in", rejected: "not saved" }))
    .toEqual({ status: "failed", error: "not saved" });
});
