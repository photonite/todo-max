"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { endLocalSession } from "@/lib/auth-transition";
import { acceptBoardShareMutation, declineBoardShareMutation } from "@/lib/todos/invitation-response-mutations";

export async function acceptBoardShare(token: string) {
  redirect(await acceptBoardShareMutation(token, await requireUser()));
}

export async function declineBoardShare(token: string) {
  redirect(await declineBoardShareMutation(token, await requireUser()));
}

export async function switchBoardAccount(token: string) {
  await endLocalSession();
  redirect(`/board-invite/${encodeURIComponent(token)}`);
}
