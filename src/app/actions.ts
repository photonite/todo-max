"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { sendInviteEmail, type InviteEmailOutcome } from "@/lib/sharing/invite-email";
import { hashToken, newToken } from "@/lib/sharing/token";
import { validateTodo } from "@/lib/todos/validation";
import type { Status } from "@/lib/todos/view";

export type FormState = {
  error?: string;
  saved?: number;
  values?: { title: string; description: string; dueDate: string };
  /** Set when someone else changed the description first: what it says now. */
  conflict?: { version: number; description: string };
};

const CONFLICT = "The description was changed while you were editing. Check it below. Saving again will replace it.";
const normalize = (s: string) => s.replace(/\r\n/g, "\n");
type Client = Awaited<ReturnType<typeof createClient>>;

async function conflictState(
  supabase: Client,
  id: string,
  values: NonNullable<FormState["values"]>,
): Promise<FormState> {
  const { data } = await supabase
    .from("todos")
    .select("description, description_version")
    .eq("id", id)
    .maybeSingle();
  if (!data) return { error: "This todo is no longer available to you.", values };
  return {
    error: CONFLICT,
    values,
    conflict: { version: data.description_version, description: data.description ?? "" },
  };
}

const read = (form: FormData) => ({
  title: String(form.get("title") ?? ""),
  description: String(form.get("description") ?? ""),
  dueDate: String(form.get("dueDate") ?? ""),
});

export async function createTodo(_: FormState, form: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser();
  const values = read(form);
  const result = validateTodo(values);
  if (!result.ok) return { error: result.error, values };

  const { error } = await supabase.from("todos").insert({ ...result.value, owner_id: user.id });
  if (error) return { error: "Couldn't save the todo. Please try again.", values };

  revalidatePath("/");
  return { saved: Date.now() };
}

export async function updateTodo(id: string, _: FormState, form: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const values = read(form);
  const result = validateTodo(values);
  if (!result.ok) return { error: result.error, values };

  // Only write the description if this editor changed it, and only over the version they saw.
  const descriptionChanged = normalize(values.description) !== normalize(String(form.get("baseDescription") ?? ""));
  const { description, ...rest } = result.value;
  let query = supabase
    .from("todos")
    .update(descriptionChanged ? { ...rest, description } : rest)
    .eq("id", id);
  if (descriptionChanged) query = query.eq("description_version", Number(form.get("baseVersion")));

  const { data, error } = await query.select("id");
  if (error) return { error: "Couldn't save the todo. Please try again.", values };
  if (!data?.length)
    return descriptionChanged
      ? conflictState(supabase, id, values)
      : { error: "Couldn't save the todo. Please try again.", values };

  revalidatePath("/");
  return { saved: Date.now() };
}

export async function updateDescription(id: string, _: FormState, form: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const values = { ...read(form), title: "", dueDate: "" };
  const result = validateTodo({ ...values, title: "unused" });
  if (!result.ok) return { error: result.error, values };

  const { data, error } = await supabase.rpc("set_todo_description", {
    p_todo_id: id,
    p_description: result.value.description ?? "",
    p_version: Number(form.get("baseVersion")),
  });
  if (error) return { error: "Couldn't save the description. Please try again.", values };
  if (!data) return conflictState(supabase, id, values);

  revalidatePath("/");
  return { saved: Date.now() };
}

export async function setStatus(id: string, status: Status) {
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("set_todo_status", { p_todo_id: id, p_status: status });
  if (error) throw new Error("Couldn't update the todo.");
  revalidatePath("/");
}

export type ShareState = {
  error?: string;
  path?: string;
  /** Set when the owner asked for the invitation to be emailed. */
  email?: { to: string; outcome: InviteEmailOutcome };
};

export async function createShare(id: string, _: ShareState, form: FormData): Promise<ShareState> {
  const { supabase } = await requireUser();
  const mode = form.get("mode") === "invite" ? "invite" : "link";
  const email = String(form.get("email") ?? "").trim();
  if (mode === "invite" && !/^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(email))
    return { error: "Enter a valid email address." };

  const token = newToken();
  const { data, error } = await supabase
    .from("todo_shares")
    .insert({
      todo_id: id,
      mode,
      token_hash: hashToken(token),
      invited_email: mode === "invite" ? email : null,
    })
    .select("id")
    .single();
  if (error) return { error: error.code === "23505" ? "This todo is already shared." : "Couldn't share the todo. Please try again." };

  revalidatePath("/");
  const path = `/s/${token}`;
  if (mode !== "invite" || form.get("notify") !== "on") return { path };
  return { path, email: { to: email, outcome: await sendInviteEmail(supabase, data.id, token) } };
}

export async function removeSuggestion(canonical: string) {
  const { supabase, user } = await requireUser();
  const { error } = await supabase.from("invite_contacts").delete().eq("owner_id", user.id).eq("canonical", canonical);
  if (error) throw new Error("Couldn't remove the suggestion.");
  revalidatePath("/");
}

export async function revokeShare(id: string) {
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("revoke_share", { p_todo_id: id });
  if (error) throw new Error("Couldn't revoke the share.");
  revalidatePath("/");
}

export async function acceptShare(token: string) {
  const { supabase } = await requireUser();
  const { data, error } = await supabase.rpc("accept_share", { p_token: token });
  if (error) throw new Error("Couldn't accept the todo.");
  // If it was taken or revoked in the meantime, the share page explains that.
  redirect(data ? "/" : `/s/${encodeURIComponent(token)}`);
}

export async function rejectShare(token: string) {
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("reject_share", { p_token: token });
  if (error) throw new Error("Couldn't reject the todo.");
  // The share page shows the outcome, including "no longer available" if it changed meanwhile.
  redirect(`/s/${encodeURIComponent(token)}`);
}

export async function switchAccount(token: string) {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect(`/s/${encodeURIComponent(token)}`);
}

export async function deleteTodo(id: string) {
  const { supabase } = await requireUser();
  const { error } = await supabase.from("todos").delete().eq("id", id);
  if (error) throw new Error("Couldn't delete the todo.");
  revalidatePath("/");
}

export async function setPinned(id: string, pinned: boolean) {
  const { supabase, user } = await requireUser();
  const { error } = pinned
    ? await supabase
        .from("todo_pins")
        .upsert({ user_id: user.id, todo_id: id }, { onConflict: "user_id,todo_id", ignoreDuplicates: true })
    : await supabase.from("todo_pins").delete().eq("user_id", user.id).eq("todo_id", id);
  if (error) throw new Error("Couldn't update the pin.");
  revalidatePath("/");
}

export async function markAllNotificationsRead() {
  const { supabase, user } = await requireUser();
  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", user.id)
    .is("read_at", null);
  if (error) throw new Error("Couldn't update the notifications.");
  revalidatePath("/");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}
