import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createBrowserClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";
import { hashToken } from "../src/lib/sharing/token";
import { localAccessToken, localSessionCookies } from "./local-session";

test.skip(process.env.RUN_LOCAL_BOARD_E2E !== "1", "Requires explicitly enabled local Supabase test users.");

test("keeps cookie sessions, refresh, sign-out and invitation switching working", async ({ browser }) => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !publicKey || !secret || !["127.0.0.1", "localhost"].includes(new URL(url).hostname) || new URL(url).port !== "54321") {
    throw new Error("Local Supabase URL and keys are required.");
  }
  const admin = createClient(url, secret, { auth: { autoRefreshToken: false, persistSession: false } });
  const ids: string[] = [];
  const context = await browser.newContext();

  try {
    const emails = [`old-${randomUUID()}@example.test`, `new-${randomUUID()}@example.test`, `owner-${randomUUID()}@example.test`];
    for (const email of emails) {
      const { data, error } = await admin.auth.admin.createUser({ email, email_confirm: true });
      if (error || !data.user) throw error ?? new Error("Could not create a local test user.");
      ids.push(data.user.id);
    }

    const oldCookies = await localSessionCookies(url, publicKey, ids[0], emails[0]);
    await context.addCookies(oldCookies.map((cookie) => ({ ...cookie, url: "http://localhost:3100" })));
    const page = await context.newPage();
    const { data: board, error: boardError } = await admin.from("boards")
      .insert({ user_id: ids[2], name: "Session test", color: "yellow", position: 0 })
      .select("id").single();
    if (boardError) throw boardError;
    const token = randomUUID();
    execFileSync("docker", ["exec", "supabase_db_todo-max", "psql", "-U", "postgres", "-d", "postgres", "-v", "ON_ERROR_STOP=1", "-c",
      `insert into public.board_invites (board_id, invited_email, token_hash) values ('${board.id}', '${emails[1]}', '${hashToken(token)}')`]);
    await page.goto(`/board-invite/${token}`);
    await page.getByRole("button", { name: "Switch account" }).click();
    await expect(page.getByText("You've been invited to a shared board. Sign in to continue.")).toBeVisible();

    let sessionCookies: { name: string; value: string }[] = [];
    const auth = createBrowserClient(url, publicKey, {
      isSingleton: false,
      cookies: {
        getAll: () => sessionCookies,
        setAll: (next) => {
          for (const cookie of next) {
            sessionCookies = sessionCookies.filter((old) => old.name !== cookie.name);
            if (cookie.options.maxAge !== 0) sessionCookies.push({ name: cookie.name, value: cookie.value });
          }
        },
      },
    });

    const oauth = await auth.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: "http://localhost:3100/auth/callback", skipBrowserRedirect: true },
    });
    if (oauth.error) throw oauth.error;
    const cookieName = `sb-${new URL(url).hostname.split(".")[0]}-auth-token`;
    expect(sessionCookies.some((cookie) => cookie.name === `${cookieName}-code-verifier`)).toBe(true);
    const { data: link, error: linkError } = await admin.auth.admin.generateLink({ type: "magiclink", email: emails[1] });
    if (linkError) throw linkError;
    const { error: signInError } = await auth.auth.verifyOtp({ token_hash: link.properties.hashed_token, type: "magiclink" });
    if (signInError) throw signInError;
    const sessionCookie = sessionCookies.find((cookie) => cookie.name === cookieName);
    if (!sessionCookie?.value.startsWith("base64-")) throw new Error("Expected an unchunked session cookie.");
    const session = JSON.parse(Buffer.from(sessionCookie.value.slice(7), "base64url").toString("utf8"));
    session.expires_at = Math.floor(Date.now() / 1000) - 1;
    sessionCookie.value = `base64-${Buffer.from(JSON.stringify(session)).toString("base64url")}`;
    await context.addCookies(sessionCookies.map((cookie) => ({ ...cookie, url: "http://localhost:3100" })));
    await page.goto(`/board-invite/${token}`);
    await page.getByRole("button", { name: "Join board" }).click();
    await expect(page).toHaveURL(new RegExp(`/b/${board.id}`));
    expect((await context.cookies()).find((cookie) => cookie.name === sessionCookie.name)?.value).not.toBe(sessionCookie.value);
    await page.getByRole("button", { name: "Account" }).click();
    await expect(page.getByText(emails[1])).toBeVisible();
    await page.getByRole("button", { name: "Sign out" }).click();
    await page.waitForURL("**/login");
  } finally {
    await context.close();
    for (const id of ids) {
      const { error } = await admin.auth.admin.deleteUser(id);
      if (error) throw error;
    }
  }
});

test("independent account transitions reject cross-origin requests and clear the session", async ({ browser }) => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !publicKey || !secret || !["127.0.0.1", "localhost"].includes(new URL(url).hostname) || new URL(url).port !== "54321") {
    throw new Error("Local Supabase URL and keys are required.");
  }
  const admin = createClient(url, secret, { auth: { autoRefreshToken: false, persistSession: false } });
  const email = `transition-${randomUUID()}@example.test`;
  const created = await admin.auth.admin.createUser({ email, email_confirm: true });
  if (created.error || !created.data.user) throw created.error ?? new Error("Could not create a local test user.");
  const context = await browser.newContext();
  try {
    const cookies = await localSessionCookies(url, publicKey, created.data.user.id, email);
    const page = await context.newPage();
    const restore = async () => context.addCookies(cookies.map((cookie) => ({ ...cookie, url: "http://localhost:3100" })));
    await restore();
    const crossOrigin = await page.request.post("http://localhost:3100/api/account/sign-out", {
      headers: { origin: "https://other.example" },
    });

    expect(crossOrigin.status()).toBe(403);
    expect((await context.cookies()).some((cookie) => cookie.name.includes("auth-token") && cookie.value)).toBe(true);

    for (const [path, destination] of [
      ["/api/account/sign-out", "/login"],
      ["/api/account/switch-todo", "/s/test-token"],
      ["/api/account/switch-board", "/board-invite/test-token"],
    ]) {
      await restore();
      const response = await page.request.post(`http://localhost:3100${path}`, {
        headers: { origin: "http://localhost:3100" },
        ...(path === "/api/account/sign-out" ? {} : { multipart: { token: "test-token" } }),
      });
      expect(response.status()).toBe(200);
      expect(await response.json()).toEqual({ destination });
      expect((await context.cookies()).some((cookie) => cookie.name.includes("auth-token") && cookie.value)).toBe(false);
    }
    const alreadySignedOut = await page.request.post("http://localhost:3100/api/account/sign-out", {
      headers: { origin: "http://localhost:3100" },
    });
    expect(await alreadySignedOut.json()).toEqual({ destination: "/login" });
  } finally {
    await context.close();
    const { error } = await admin.auth.admin.deleteUser(created.data.user.id);
    if (error) throw error;
  }
});

test("a delayed tracked save cannot restore a session after an account change", async ({ browser }) => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !publicKey || !secret || !["127.0.0.1", "localhost"].includes(new URL(url).hostname) || new URL(url).port !== "54321") {
    throw new Error("Local Supabase URL and keys are required.");
  }
  const admin = createClient(url, secret, { auth: { autoRefreshToken: false, persistSession: false } });
  const email = `late-save-${randomUUID()}@example.test`;
  const created = await admin.auth.admin.createUser({ email, email_confirm: true });
  if (created.error || !created.data.user) throw created.error ?? new Error("Could not create a local test user.");
  const userId = created.data.user.id;
  const users = [userId];
  const context = await browser.newContext();
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  try {
    const nextEmail = `next-account-${randomUUID()}@example.test`;
    const nextUser = await admin.auth.admin.createUser({ email: nextEmail, email_confirm: true });
    if (nextUser.error || !nextUser.data.user) throw nextUser.error ?? new Error("Could not create the next local test user.");
    users.push(nextUser.data.user.id);
    const cookies = await localSessionCookies(url, publicKey, userId, email);
    await context.addCookies(cookies.map((cookie) => ({ ...cookie, url: "http://localhost:3100" })));
    const savingPage = await context.newPage();
    const accountPage = await context.newPage();
    await savingPage.goto("/privacy");
    await accountPage.goto("/");

    let responseArrived: { status: number; setCookie: string | undefined } | undefined;
    await savingPage.route("**/api/form-saves/todos", async (route) => {
      const response = await route.fetch();
      responseArrived = { status: response.status(), setCookie: response.headers()["set-cookie"] };
      await gate;
      await route.fulfill({ response });
    });

    const title = `Delayed save ${randomUUID()}`;
    const save = savingPage.evaluate(async ({ token, title }) => {
      const body = new FormData();
      body.set("title", title);
      const response = await fetch("/api/form-saves/todos", {
        method: "POST",
        credentials: "omit",
        headers: { authorization: `Bearer ${token}`, "x-form-locale": "en" },
        body,
      });
      return { status: response.status, result: await response.json() };
    }, { token: localAccessToken(url, userId, email), title });

    await expect.poll(() => responseArrived, { timeout: 10_000 }).toEqual({ status: 200, setCookie: undefined });
    await accountPage.getByRole("button", { name: "Account" }).click();
    await accountPage.getByRole("button", { name: "Sign out" }).click();
    await accountPage.waitForURL("**/login");
    expect((await context.cookies()).some((cookie) => cookie.name.includes("auth-token") && cookie.value)).toBe(false);

    const nextCookies = await localSessionCookies(url, publicKey, nextUser.data.user.id, nextEmail);
    await context.addCookies(nextCookies.map((cookie) => ({ ...cookie, url: "http://localhost:3100" })));
    await accountPage.goto("/");
    await accountPage.getByRole("button", { name: "Account" }).click();
    await expect(accountPage.locator("main").getByText(nextEmail)).toBeVisible();

    release();
    expect(await save).toMatchObject({ status: 200, result: { saved: expect.any(Number) } });
    await accountPage.reload();
    await accountPage.getByRole("button", { name: "Account" }).click();
    await expect(accountPage.locator("main").getByText(nextEmail)).toBeVisible();
    const saved = await admin.from("todos").select("id").eq("owner_id", userId).eq("title", title);
    if (saved.error) throw saved.error;
    expect(saved.data).toHaveLength(1);
  } finally {
    release();
    await context.close();
    for (const id of users) {
      const { error } = await admin.auth.admin.deleteUser(id);
      if (error) throw error;
    }
  }
});
