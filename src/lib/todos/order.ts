export function orderTodos<T extends { created_at: string; pinned: boolean }>(todos: T[]): T[] {
  return [...todos].sort(
    (a, b) =>
      Number(b.pinned) - Number(a.pinned) ||
      Date.parse(b.created_at) - Date.parse(a.created_at),
  );
}

export function formatDueDate(value: string): string {
  // A due date is a calendar day: format in UTC so it never shifts with the timezone.
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00Z`));
}
