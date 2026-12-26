"use client";

import { useSyncExternalStore } from "react";
import { useLocale, useTranslations } from "next-intl";
import { intlTag } from "../../../i18n/translate";
import { formatDueDate, isOverdue } from "../../../lib/todos/order";
import type { Status } from "../../../lib/todos/view";
import { Icon } from "@/app/_components/ui/icon";

const subscribe = () => () => {};

function localToday() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Only the browser knows the viewer's day, so the server renders the plain date. */
export function DueDate({ date, status, compact = false }: { date: string; status: Status | null; /** Only the date is shown; the words are still read out. */ compact?: boolean }) {
  const t = useTranslations("due");
  const tag = intlTag(useLocale());
  const words = compact ? "sr-only" : undefined;
  const today = useSyncExternalStore(subscribe, localToday, () => null);
  if (today && isOverdue(date, today, status))
    return <span data-testid="overdue" className="font-medium text-danger"><Icon e={compact ? "⚠️" : "📅"} />{" "}<span><span className={words}>{t("overdue")}</span>{formatDueDate(date, tag)}</span></span>;
  return <span><Icon e="📅" />{" "}<span><span className={words}>{t("due")}</span>{formatDueDate(date, tag)}</span></span>;
}
