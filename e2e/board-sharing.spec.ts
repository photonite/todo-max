import { execFileSync } from "node:child_process";
import { createHmac, randomUUID } from "node:crypto";
import { createBrowserClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { expect, test, type Browser, type BrowserContext } from "@playwright/test";

test.skip(process.env.RUN_LOCAL_BOARD_E2E !== "1", "Requires explicitly enabled local Supabase test users.");

test("shares an existing board, joins by link, and manages members", async ({ browser }, testInfo) => {
  testInfo.setTimeout(120_000);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !publicKey || !secret || !["127.0.0.1", "localhost"].includes(new URL(url).hostname) || new URL(url).port !== "54321") {
    throw new Error("Local Supabase URL and keys are required.");
  }
  const admin = createClient(url, secret, { auth: { autoRefreshToken: false, persistSession: false } });
  const jwtSecret = execFileSync("docker", ["exec", "supabase_auth_todo-max", "printenv", "GOTRUE_JWT_SECRET"], { encoding: "utf8" }).trim();
  const ids: string[] = [];
  const contexts: BrowserContext[] = [];

  async function signedIn(name: string, browserInstance: Browser) {
    const email = `board-test-${randomUUID()}@example.test`;
    const created = await admin.auth.admin.createUser({ email, email_confirm: true, user_metadata: { full_name: name } });
    if (created.error || !created.data.user) throw new Error("Could not create a local test user.");
    ids.push(created.data.user.id);
    let cookies: { name: string; value: string }[] = [];
    const client = createBrowserClient(url!, publicKey!, {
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
    const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
    const now = Math.floor(Date.now() / 1000);
    const payload = `${encode({ alg: "HS256", typ: "JWT" })}.${encode({ aud: "authenticated", role: "authenticated", sub: created.data.user.id, email, iat: now, exp: now + 3600 })}`;
    const accessToken = `${payload}.${createHmac("sha256", jwtSecret).update(payload).digest("base64url")}`;
    const signedIn = await client.auth.setSession({ access_token: accessToken, refresh_token: "local-board-test" });
    if (signedIn.error) throw new Error(`Could not sign in the local test user: ${signedIn.error.message}`);
    const context = await browserInstance.newContext();
    contexts.push(context);
    await context.addCookies(cookies.map((cookie) => ({ ...cookie, url: "http://localhost:3100" })));
    return context.newPage();
  }

  try {
    const owner = await signedIn("Board Owner", browser);
    const member = await signedIn("Board Member", browser);
    const errors: string[] = [];
    owner.on("pageerror", (error) => errors.push(error.message));
    member.on("pageerror", (error) => errors.push(error.message));

    await owner.goto("/");
    await owner.getByTestId("board-title").hover();
    await owner.getByTestId("board-add").click();
    const addBoard = owner.getByTestId("add-board");
    await addBoard.getByRole("textbox", { name: "New board" }).fill("Team");
    await addBoard.getByRole("button", { name: "Add", exact: true }).click();
    const titleButton = owner.getByTestId("board-title").filter({ hasText: "Team" });
    await expect(titleButton).toBeVisible();
    await expect(owner.getByTestId("board-people")).toHaveCount(0);

    await owner.getByTestId("pad").click();
    await owner.getByRole("textbox", { name: "Title" }).fill("Existing shared card");
    await owner.getByRole("button", { name: "Add", exact: true }).click();
    const card = owner.getByTestId("todo").filter({ hasText: "Existing shared card" });
    await expect(card).toBeVisible();
    await card.getByTestId("note-link").click();
    await expect(owner.getByTestId("detail")).toContainText("Existing shared card");
    await owner.keyboard.press("Escape");

    await titleButton.getByTestId("board-title-edit").click();
    await expect(owner.getByTestId("manage-board").getByTestId("board-sharing")).toHaveCount(0);
    await owner.getByTestId("manage-board").getByRole("button", { name: "Done" }).click();
    await titleButton.click();
    await owner.getByTestId("board-tab-sharing").click();
    const sharing = owner.getByTestId("board-sharing");
    await expect(sharing).toContainText("Members can see all cards");
    await expect(sharing.getByRole("combobox", { name: "Email address" })).toBeVisible();
    await sharing.getByRole("button", { name: "Create link" }).click();
    await sharing.getByRole("button", { name: "Cancel" }).click();
    await expect(sharing.getByRole("button", { name: "Create link" })).toBeEnabled();
    await sharing.getByRole("button", { name: "Create link" }).click();
    await sharing.getByRole("button", { name: "Confirm" }).click();
    const link = await sharing.getByRole("textbox", { name: "Board invitation link" }).inputValue();
    await owner.getByRole("dialog", { name: "Board", exact: true }).getByRole("button", { name: "Done" }).click();
    const ownerPeople = owner.getByTestId("board-people");
    await expect(ownerPeople.getByTestId("board-owner")).toBeVisible();
    await expect(titleButton).toHaveAttribute("aria-label", "Team, shared board. Show the boards");
    await titleButton.click();
    await expect(owner.getByTestId("board-flags").getByRole("link", { name: "Team, shared board" })).toBeVisible();
    await ownerPeople.getByTestId("board-add-people").click();

    await member.goto(link);
    await member.getByRole("button", { name: "Join board" }).click();
    await expect(member.getByTestId("todo").filter({ hasText: "Existing shared card" })).toBeVisible();
    const memberPeople = member.getByTestId("board-people");
    await expect(memberPeople.locator('[data-tooltip="Board Owner (Owner)"]')).toBeVisible();
    await expect(memberPeople.locator('[data-tooltip="Board Member"]')).toHaveCount(0);
    await expect(memberPeople.getByTestId("avatar-initials")).toHaveCount(1);
    await expect(ownerPeople.locator('[data-tooltip="Board Member"]')).toBeVisible();
    await member.setViewportSize({ width: 390, height: 844 });
    await expect(memberPeople.locator('[data-tooltip="Board Owner (Owner)"]')).toBeVisible();
    await expect(sharing.getByTestId("board-member").filter({ hasText: "Board Member" })).toBeVisible();
    await sharing.getByTestId("board-member").filter({ hasText: "Board Member" }).getByRole("button", { name: "Make admin" }).click();
    await expect(sharing.getByTestId("board-member").filter({ hasText: "Board Member" })).toContainText("Admin");
    await owner.getByRole("dialog", { name: "Board", exact: true }).getByRole("button", { name: "Done" }).click();
    expect(errors).toEqual([]);
  } finally {
    testInfo.setTimeout(testInfo.timeout + 30_000);
    try {
      const results = await Promise.all(ids.map((id) => admin.auth.admin.deleteUser(id)));
      if (results.some(({ error }) => error)) throw new Error("Could not remove a local test user.");
    } finally {
      for (const context of contexts) await context.close();
    }
  }
});
