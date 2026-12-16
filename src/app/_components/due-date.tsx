"use client";

import { useSyncExternalStore } from "react";
import { formatDueDate, isOverdue } from "@/lib/todos/order";
import type { Status } from "@/lib/todos/view";

const subscribe = () => () => {};

function localToday() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Only the browser knows the viewer's day, so the server renders the plain date. */
export function DueDate({ date, status }: { date: string; status: Status }) {
  const today = useSyncExternalStore(subscribe, localToday, () => null);
  if (today && isOverdue(date, today, status))
    return <span data-testid="overdue" className="font-medium text-danger"><span aria-hidden>📅 </span><span>Overdue · {formatDueDate(date)}</span></span>;
  return <span><span aria-hidden>📅 </span><span>Due {formatDueDate(date)}</span></span>;
}
