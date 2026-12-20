import { createClient, isAuthRetryableFetchError } from "@supabase/supabase-js";
import { isLocale } from "@/i18n/locales";
import { supabaseKey, supabaseUrl } from "@/lib/supabase/env";

const MAX_BODY_BYTES = 1024 * 1024;

export function isSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const host = (request.headers.get("x-forwarded-host") ?? request.headers.get("host"))?.split(",")[0].trim();
  const protocol = (request.headers.get("x-forwarded-proto")?.split(",")[0].trim() ?? new URL(request.url).protocol.slice(0, -1)).toLowerCase();
  try {
    const parsed = origin ? new URL(origin) : null;
    if (!host || (protocol !== "http" && protocol !== "https")) return false;
    const expected = new URL(`${protocol}://${host}`);
    return expected.host === host.toLowerCase().replace(/:(80|443)$/, (port) =>
      (protocol === "http" && port === ":80") || (protocol === "https" && port === ":443") ? "" : port)
      && parsed?.origin === origin && parsed.origin === expected.origin;
  } catch {
    return false;
  }
}

export async function authorizeSave(request: Request) {
  if (!isSameOrigin(request)) return { response: new Response("Invalid origin", { status: 403 }) };

  const locale = request.headers.get("x-form-locale");
  if (!isLocale(locale)) return { response: new Response("Invalid locale", { status: 400 }) };
  const authorization = request.headers.get("authorization");
  const token = authorization?.match(/^Bearer ([^\s]+)$/i)?.[1];
  if (!token) return { response: new Response("Authentication required", { status: 401 }) };

  const supabase = createClient(supabaseUrl, supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data: { user }, error } = await supabase.auth.getUser(token);
  if (error && (isAuthRetryableFetchError(error) || !error.status || error.status >= 500)) {
    console.error("Could not verify the save session:", error.message);
    return { response: new Response("Authentication service unavailable", { status: 503 }) };
  }
  if (error || !user) return { response: new Response("Authentication required", { status: 401 }) };
  return { actor: { supabase, user }, locale };
}

export async function readSaveForm(request: Request) {
  const contentType = request.headers.get("content-type");
  if (!contentType?.toLowerCase().startsWith("multipart/form-data;")) {
    return { response: new Response("Expected form data", { status: 415 }) };
  }
  if (!request.body) return { response: new Response("Missing form data", { status: 400 }) };
  const reader = request.body.getReader();
  const chunks: ArrayBuffer[] = [];
  let length = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > MAX_BODY_BYTES) {
      await reader.cancel();
      return { response: new Response("Form data too large", { status: 413 }) };
    }
    chunks.push(Uint8Array.from(value).buffer);
  }
  let form: FormData;
  try {
    form = await new Response(new Blob(chunks), { headers: { "content-type": contentType } }).formData();
  } catch {
    return { response: new Response("Invalid form data", { status: 400 }) };
  }
  if ([...form.values()].some((value) => typeof value !== "string")) {
    return { response: new Response("Invalid form data", { status: 400 }) };
  }
  return { form };
}
