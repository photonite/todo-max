import { createServerClient, type CookieMethodsServer } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";
import type { Database } from "./database.types";
import { supabaseKey, supabaseUrl } from "./env";

async function serverCookies(): Promise<CookieMethodsServer> {
  const cookieStore = await cookies();
  // The client reads the clock as soon as it is made, to see when the session runs out, so it is made while the request is being answered.
  await io();
  return {
    getAll: () => cookieStore.getAll(),
    setAll: (toSet) => {
      try {
        toSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
      } catch {
        // Server Components cannot write cookies; the proxy refreshes the session.
      }
    },
  };
}

export async function createClient() {
  return createServerClient(supabaseUrl, supabaseKey, { cookies: await serverCookies() });
}

export async function createTypedClient() {
  return createServerClient<Database>(supabaseUrl, supabaseKey, { cookies: await serverCookies() });
}
