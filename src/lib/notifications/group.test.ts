import { expect, test } from "vitest";
import { ago as agoIn, groupByDay } from "./group";
import { translatorFor } from "@/i18n/translate";

const ago = (iso: string, now: Date) => agoIn(iso, now, translatorFor("en", "notifications"));

const now = new Date(2026, 11, 16, 15, 0);
const at = (...args: [number, number, number, number, number]) => ({ created_at: new Date(...args).toISOString() });

test("splits at the viewer's midnight, keeping the order", () => {
  const morning = at(2026, 11, 16, 0, 5), noon = at(2026, 11, 16, 12, 0), lastNight = at(2026, 11, 15, 23, 55);
  expect(groupByDay([noon, morning, lastNight], now)).toEqual({ today: [noon, morning], earlier: [lastNight] });
});

test.each([
  [30, "now"], [125, "2m"], [3 * 3600, "3h"], [5 * 86400, "5d"], [15 * 86400, "2w"], [70 * 86400, "2mo"], [800 * 86400, "2y"],
])("%i seconds ago is %s", (seconds, expected) => {
  expect(ago(new Date(now.getTime() - seconds * 1000).toISOString(), now)).toBe(expected);
});
