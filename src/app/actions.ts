"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { validateTodo } from "@/lib/todos/validation";

export type FormState = {
  error?: string;
  saved?: number;
  values?: { title: string; description: string; dueDate: string };
};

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

  const { data, error } = await supabase.from("todos").update(result.value).eq("id", id).select("id");
  if (error || !data?.length) return { error: "Couldn't save the todo. Please try again.", values };

  revalidatePath("/");
  return { saved: Date.now() };
}

export async function setDone(id: string, done: boolean) {
  const { supabase } = await requireUser();
  const { error } = await supabase
    .from("todos")
    .update({ status: done ? "done" : "open" })
    .eq("id", id);
  if (error) throw new Error("Couldn't update the todo.");
  revalidatePath("/");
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

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}
