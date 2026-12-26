import { NextIntlClientProvider } from "next-intl";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";
import { messagesFor } from "../../../i18n/messages";
import { EmojiPicker } from "./emoji-picker";

describe("emoji picker", () => {
  test.each([
    ["en", "Vacation and travel", "Camping and outdoors", "Study", "Work", "Party"],
    ["es", "Vacaciones y viajes", "Campamento y aire libre", "Estudio", "Trabajo", "Fiesta"],
    ["ar", "العطلات والسفر", "التخييم والطبيعة", "الدراسة", "العمل", "الاحتفال"],
  ] as const)("renders localized use-case groups in %s", (locale, ...groups) => {
    const html = renderToStaticMarkup(
      <NextIntlClientProvider locale={locale} messages={messagesFor(locale)}>
        <EmojiPicker input={{ current: null }} />
      </NextIntlClientProvider>,
    );
    for (const group of groups) expect(html).toContain(`role="group" aria-label="${group}"`);
    for (const emoji of ["🧳", "🏕️", "🎓", "💼", "🥂"]) expect(html).toContain(`aria-label="${emoji}"`);
  });
});
