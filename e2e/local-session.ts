import { execFileSync } from "node:child_process";
import { createHmac } from "node:crypto";
import { createBrowserClient } from "@supabase/ssr";
import { expect, type Page } from "@playwright/test";

/** The app under test, as playwright.config.ts serves it. */
export const appBase = process.env.E2E_BASE_URL ?? "http://localhost:3100";

export function localAccessToken(url: string, userId: string, email: string, expiresIn = 3600) {
  const parsed = new URL(url);
  if (!["127.0.0.1", "localhost"].includes(parsed.hostname) || parsed.port !== "54321") {
    throw new Error("A local Supabase URL on port 54321 is required.");
  }
  const jwtSecret = execFileSync("docker", ["exec", "supabase_auth_todo-max", "printenv", "GOTRUE_JWT_SECRET"], { encoding: "utf8" }).trim();
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  const payload = `${encode({ alg: "HS256", typ: "JWT" })}.${encode({ aud: "authenticated", role: "authenticated", sub: userId, email, iat: now + Math.min(expiresIn - 1, 0), exp: now + expiresIn })}`;
  return `${payload}.${createHmac("sha256", jwtSecret).update(payload).digest("base64url")}`;
}

export async function localSessionCookies(url: string, publicKey: string, userId: string, email: string) {
  const accessToken = localAccessToken(url, userId, email);
  let cookies: { name: string; value: string }[] = [];
  const client = createBrowserClient(url, publicKey, {
    isSingleton: false,
    cookies: {
      getAll: () => cookies,
      setAll: (next) => {
        for (const cookie of next) {
          cookies = cookies.filter((old) => old.name !== cookie.name);
          if (cookie.options.maxAge !== 0) cookies.push({ name: cookie.name, value: cookie.value });
        }
      },
    },
  });
  const session = await client.auth.setSession({ access_token: accessToken, refresh_token: "local-e2e-test" });
  if (session.error) throw new Error(`Could not create a local test session: ${session.error.message}`);
  return cookies;
}

/** While a board first loads, its header can be on the page twice for a moment; wait until there is one. */
export async function waitForSingleHeader(page: Page) {
  await expect(page.getByTestId("board-title")).toHaveCount(1);
}
