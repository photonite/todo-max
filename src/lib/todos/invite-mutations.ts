import { revalidatePath } from "next/cache";
import type { InviteResult, InviteState } from "@/app/actions";
import type { Translate } from "@/i18n/translate";
import type { requireUser } from "@/lib/auth";
import { sendInviteEmail } from "@/lib/sharing/invite-email";
import { hashToken, newToken } from "@/lib/sharing/token";

type Actor = Awaited<ReturnType<typeof requireUser>>;
const emailPattern = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;

export async function invitePeopleMutation(id: string, form: FormData, { supabase }: Actor, t: Translate): Promise<InviteState> {
  const emails = [...new Set(
    form.getAll("email").flatMap((v) => String(v).split(/[,;]/)).map((v) => v.trim()).filter(Boolean),
  )];
  if (!emails.length) return { error: t("enterAnEmailAddress") };
  const results: InviteResult[] = [];
  for (const email of emails) {
    if (!emailPattern.test(email)) {
      results.push({ email, status: "invalid" });
      continue;
    }
    const token = newToken();
    const { data, error } = await supabase.rpc("invite_to_todo", {
      p_todo_id: id, p_email: email, p_token_hash: hashToken(token),
    });
    if (error) {
      results.push({ email, status: "error" });
    } else if (data.status !== "created") {
      results.push({ email, status: data.status });
    } else {
      const assigned = form.get("assign") === "on"
        ? !(await supabase.rpc("set_invite_assigned", { p_todo_id: id, p_invite_id: data.id, p_assigned: true })).error
        : undefined;
      const outcome = form.get("notify") === "on" ? await sendInviteEmail(supabase, data.id, token) : undefined;
      results.push({ email, status: "created", path: `/s/${token}`, ...(outcome && { outcome }), ...(assigned !== undefined && { assigned }) });
    }
  }
  revalidatePath("/", "layout");
  return { results };
}

export async function inviteAndAssignMutation(id: string, email: string, { supabase }: Actor, t: Translate): Promise<{ error?: string; message?: string; path?: string }> {
  const address = email.trim();
  if (!emailPattern.test(address)) return { error: t("enterAnEmailAddress") };
  const token = newToken();
  const { data, error } = await supabase.rpc("invite_to_todo", { p_todo_id: id, p_email: address, p_token_hash: hashToken(token) });
  if (error) return { error: t("couldnTInviteThemPleaseTryAgain") };
  if (data.status === "member") return { error: t("theyReAlreadyOnThisTickThem") };
  if (data.status !== "created") return { error: t("theyReAlreadyInvitedTickThemIn") };
  const assigned = await supabase.rpc("set_invite_assigned", { p_todo_id: id, p_invite_id: data.id, p_assigned: true });
  const outcome = await sendInviteEmail(supabase, data.id, token);
  revalidatePath("/", "layout");
  if (assigned.error) return { error: t("theyReInvitedButItCouldnT") };
  return outcome === "sent"
    ? { message: `Invite sent to ${address}. It's theirs once they accept.` }
    : { message: `${address} is invited, but no email went out. Send them this link.`, path: `/s/${token}` };
}

export async function setAssignedMutation(id: string, userId: string, assigned: boolean, { supabase }: Actor) {
  const { error } = await supabase.rpc(assigned ? "assign_todo" : "unassign_todo", { p_todo_id: id, p_user_id: userId });
  if (error) throw new Error("Couldn't change who this is for.");
  revalidatePath("/", "layout");
}

export async function setInviteAssignedMutation(id: string, inviteId: string, assigned: boolean, { supabase }: Actor) {
  const { error } = await supabase.rpc("set_invite_assigned", { p_todo_id: id, p_invite_id: inviteId, p_assigned: assigned });
  if (error) throw new Error("Couldn't change who this is for.");
  revalidatePath("/", "layout");
}
