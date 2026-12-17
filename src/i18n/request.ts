import { cookies, headers } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { DEFAULT_LOCALE, fromAcceptLanguage, isLocale, LOCALE_COOKIE } from "./locales";
import { messagesFor } from "./messages";

// The language is the one chosen (kept in a cookie, copied from the profile), else the browser's.
export default getRequestConfig(async () => {
  const chosen = (await cookies()).get(LOCALE_COOKIE)?.value;
  const locale = isLocale(chosen) ? chosen : fromAcceptLanguage((await headers()).get("accept-language")) ?? DEFAULT_LOCALE;
  return { locale, messages: messagesFor(locale) };
});
