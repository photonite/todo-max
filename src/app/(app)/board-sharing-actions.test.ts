import { beforeEach, describe, expect, test, vi } from "vitest";

const rpc = vi.fn();
const sendBoardInviteEmail = vi.fn();
vi.mock("@/lib/auth", () => ({ requireUser: async () => ({ supabase: { rpc }, user: { id: "owner" } }) }));
vi.mock("@/lib/sharing/board-invite-email", () => ({
  sendBoardInviteEmail: (...args: unknown[]) => sendBoardInviteEmail(...args),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { hashToken } from "@/lib/sharing/token";
import { addBoardCard, inviteBoardMember, removeBoardCard, replaceBoardLink, setBoardMemberRole, shareBoard, updateSharedBoard } from "./board-sharing-actions";

const board = "af040000-0000-0000-0000-000000000011";
const member = "af040000-0000-0000-0000-000000000002";
const invite = "af040000-0000-0000-0000-000000000031";

beforeEach(() => {
  vi.resetAllMocks();
  sendBoardInviteEmail.mockResolvedValue("sent");
});

describe("board sharing actions", () => {
  test("shares a confirmed board and surfaces authorization errors", async () => {
    rpc.mockResolvedValueOnce({ error: null }).mockResolvedValueOnce({ error: { message: "not allowed" } });
    await shareBoard(board);
    expect(rpc).toHaveBeenCalledWith("share_board", { p_board_id: board });
    await expect(shareBoard(board)).rejects.toThrow("Couldn't share the board.");
  });

  test("surfaces denied board-card changes", async () => {
    rpc.mockResolvedValue({ error: { message: "not allowed" } });
    await expect(addBoardCard(board, member)).rejects.toThrow("Couldn't add the card to the board.");
    await expect(removeBoardCard(board, member)).rejects.toThrow("Couldn't remove the card from the board.");
  });

  test("validates and saves only the requested board setting", async () => {
    rpc.mockResolvedValue({ error: null });
    await updateSharedBoard(board, { color: "blue" });
    expect(rpc).toHaveBeenCalledWith("update_shared_board", { p_board_id: board, p_name: null, p_color: "blue", p_surface: null, p_tint: null });
    await expect(updateSharedBoard(board, { color: "invalid" })).rejects.toThrow("Invalid board settings.");
  });

  test("creates an address-bound invitation and sends its token only in the link", async () => {
    rpc.mockResolvedValue({ data: { status: "created", id: invite }, error: null });
    const result = await inviteBoardMember(board, " sam@example.test ");
    expect(result.status).toBe("created");
    if (result.status !== "created") throw new Error("Invitation was not created");
    const token = result.path.split("/").pop()!;
    expect(rpc).toHaveBeenCalledWith("invite_to_board", {
      p_board_id: board, p_email: "sam@example.test", p_token_hash: hashToken(token),
    });
    expect(sendBoardInviteEmail).toHaveBeenCalledWith(expect.anything(), invite, token);
  });

  test("does not send an email for a duplicate invitation", async () => {
    rpc.mockResolvedValue({ data: { status: "exists" }, error: null });
    expect(await inviteBoardMember(board, "sam@example.test")).toEqual({ status: "exists" });
    expect(sendBoardInviteEmail).not.toHaveBeenCalled();
  });

  test("returns a reusable link while storing only its hash", async () => {
    rpc.mockResolvedValue({ error: null });
    const path = await replaceBoardLink(board);
    const token = path.split("/").pop()!;
    expect(rpc).toHaveBeenCalledWith("replace_board_link", {
      p_board_id: board, p_token_hash: hashToken(token),
    });
  });

  test("surfaces role-management failures", async () => {
    rpc.mockResolvedValue({ error: { message: "not allowed" } });
    await expect(setBoardMemberRole(board, member, "admin")).rejects.toThrow("Couldn't change the board member's role.");
  });
});
