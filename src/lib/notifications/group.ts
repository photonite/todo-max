import type { Translate } from "@/i18n/translate";

/** Splits notifications, keeping their order, into those from the viewer's today and the rest. */
export function groupByDay<T extends { created_at: string }>(notifications: T[], now: Date) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return {
    today: notifications.filter((n) => Date.parse(n.created_at) >= today),
    earlier: notifications.filter((n) => Date.parse(n.created_at) < today),
  };
}

const units = [["minute", 60], ["hour", 3600], ["day", 86400], ["week", 604800], ["month", 2629800], ["year", 31557600]] as const;

/** How long ago, briefly: "now", "2m", "3h", "5d". `t` is the "notifications" messages. */
export function ago(iso: string, now: Date, t: Translate) {
  const seconds = (now.getTime() - Date.parse(iso)) / 1000;
  if (seconds < 60) return t("now");
  const [unit, size] = units.findLast(([, size]) => seconds >= size)!;
  return t(unit, { n: Math.floor(seconds / size) });
}
