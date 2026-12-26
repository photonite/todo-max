import { NextIntlClientProvider } from "next-intl";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";
import { messagesFor } from "../../../i18n/messages";
import type { Locale } from "../../../i18n/locales";
import type { ActivityRow } from "../../../lib/todos/activity";
import { Event } from "./timeline";

const row: ActivityRow = {
  id: 1, kind: "invited", actor_id: "owner", actor_name: "Lena",
  subject_id: null, subject_name: null, previous: null, next: null,
  created_at: "2026-12-16T10:00:00Z", invite_id: "invite",
};

function render(locale: Locale, event = row, invitee = { invite_id: "invite", display_name: "Mia", avatar_url: "https://lh3.googleusercontent.com/mia" }) {
  return renderToStaticMarkup(
    <NextIntlClientProvider locale={locale} timeZone="UTC" messages={messagesFor(locale)}>
      <Event row={event} userId="viewer" avatar="https://lh3.googleusercontent.com/lena" subjectAvatar={null} invitee={invitee} />
    </NextIntlClientProvider>,
  );
}

describe("activity event presentation", () => {
  test.each(["en", "ar"] as const)("keeps the event icon and each photo beside its name in %s", (locale) => {
    const html = render(locale);
    expect(html).toContain("/emoji/2709.svg");
    expect(html).toMatch(/lena[^>]*>[\s\S]*?<bdi>[^<]*Lena[^<]*<\/bdi>/);
    expect(html).toMatch(/mia[^>]*>[\s\S]*?<bdi>[^<]*Mia[^<]*<\/bdi>/);
    const entry = html.slice(html.indexOf("<li data-testid=\"activity-entry\""));
    expect(entry.indexOf("/emoji/2709.svg")).toBeLessThan(entry.indexOf("lena"));
  });

  test("does not show an avatar for a hidden email or missing actor", () => {
    const html = render("en", { ...row, actor_id: null, actor_name: null }, { invite_id: "invite", display_name: "mia@example.com", avatar_url: "https://lh3.googleusercontent.com/mia" });
    expect(html).toContain("/emoji/2709.svg");
    expect(html).not.toContain("mia@example.com");
    expect(html).not.toContain("data-testid=\"avatar-");
  });

  test("does not show an actor photo when the localized sentence omits the actor", () => {
    const html = render("ar", { ...row, actor_id: "viewer" });
    expect(html).not.toContain("googleusercontent.com/lena");
    expect(html).toContain("googleusercontent.com/mia");
  });
});
