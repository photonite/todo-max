export type TodoFields = {
  title: string;
  description: string | null;
  due_date: string | null;
};

export type ValidationResult =
  | { ok: true; value: TodoFields }
  | { ok: false; error: string };

export const TITLE_MAX = 200;
export const DESCRIPTION_MAX = 2000;

// Count code points, as Postgres char_length does, rather than UTF-16 units.
const length = (s: string) => [...s].length;

export function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function validateTodo(input: {
  title: string;
  description: string;
  dueDate: string;
}): ValidationResult {
  const title = input.title.trim();
  if (!title) return { ok: false, error: "Enter a title." };
  if (length(title) > TITLE_MAX)
    return { ok: false, error: `Keep the title to ${TITLE_MAX} characters or fewer.` };

  // Browsers submit textarea line breaks as CRLF.
  const description = input.description.replace(/\r\n/g, "\n");
  if (length(description) > DESCRIPTION_MAX)
    return { ok: false, error: `Keep the description to ${DESCRIPTION_MAX} characters or fewer.` };

  if (input.dueDate && !isCalendarDate(input.dueDate))
    return { ok: false, error: "Enter a valid due date." };

  return {
    ok: true,
    value: {
      title,
      description: description.trim() ? description : null,
      due_date: input.dueDate || null,
    },
  };
}
