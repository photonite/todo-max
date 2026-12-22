import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { isLocale, LOCALE_COOKIE } from "@/i18n/locales";
import { authorizeSave, readSaveForm } from "@/lib/form-operations/save-request";
import { saveLocaleMutation } from "@/lib/todos/account-preference-mutations";

export async function POST(request: Request) {
  const authorized = await authorizeSave(request);
  if (authorized.response) return authorized.response;
  const body = await readSaveForm(request);
  if (body.response) return body.response;
  const locale = body.form.get("locale");
  if (!isLocale(locale)) return new Response("Invalid locale", { status: 400 });
  await saveLocaleMutation(locale, authorized.actor);
  revalidatePath("/", "layout");
  const response = NextResponse.json({});
  response.cookies.set(LOCALE_COOKIE, locale, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  return response;
}
