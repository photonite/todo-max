export const readTodoForm = (form: FormData) => ({
  title: String(form.get("title") ?? ""),
  description: String(form.get("description") ?? ""),
  dueDate: String(form.get("dueDate") ?? ""),
  ...(form.has("color") && { color: String(form.get("color")) }),
  ...(form.has("paper") && { paper: String(form.get("paper")) }),
});
