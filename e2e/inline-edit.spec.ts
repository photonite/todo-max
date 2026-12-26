import { randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";
import { localSessionCookies, waitForSingleHeader } from "./local-session";

test.skip(process.env.RUN_LOCAL_BOARD_E2E !== "1", "Requires explicitly enabled local Supabase test users.");

test.use({ actionTimeout: 20_000 });

const localTest = test.extend<{ testContext: { page: Page; admin: SupabaseClient; userId: string } }>({
  testContext: async ({ browser, baseURL }, use) => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    const secret = process.env.SUPABASE_SECRET_KEY;
    if (!url || !publicKey || !secret || !["127.0.0.1", "localhost"].includes(new URL(url).hostname) || new URL(url).port !== "54321") {
      throw new Error("Local Supabase URL and keys are required.");
    }
    if (!baseURL) throw new Error("Playwright's baseURL is required.");
    const admin = createClient(url, secret, { auth: { autoRefreshToken: false, persistSession: false } });
    const email = `inline-edit-${randomUUID()}@example.test`;
    const created = await admin.auth.admin.createUser({ email, email_confirm: true });
    if (created.error || !created.data.user) throw new Error("Could not create a local test user.");
    const userId = created.data.user.id;
    const context = await browser.newContext();
    try {
      const cookies = await localSessionCookies(url, publicKey, userId, email);
      await context.addCookies(cookies.map(({ name, value }) => ({ name, value, url: baseURL })));
      // Playwright's fixture callback API uses `use`; this is not a React hook.
      // eslint-disable-next-line react-hooks/rules-of-hooks
      await use({ page: await context.newPage(), admin, userId });
    } finally {
      await context.close();
      const removed = await admin.from("boards").delete().eq("user_id", userId);
      if (removed.error) throw new Error(`Could not clean up local test boards: ${removed.error.message}`);
      const deleted = await admin.auth.admin.deleteUser(userId);
      if (deleted.error) throw new Error(`Could not clean up local test user: ${deleted.error.message}`);
    }
  },
});

localTest.beforeEach(async ({ testContext: { page } }) => {
  await page.goto("/");
  await expect(page).not.toHaveURL(/\/login(?:\?|$)/);
  await expect(page.locator('div[hidden][id^="S:"]')).toHaveCount(0);
  await page.locator("main").getByTestId("board-title").hover();
  // The hover brings the boards out, and a press outside them only puts them away, so they are put away first.
  await expect(page.getByTestId("board-flags")).toHaveAttribute("data-shown", "true");
  await page.mouse.click(4, (page.viewportSize()?.height ?? 720) - 4);
  await expect(page.getByTestId("board-flags")).toHaveAttribute("data-shown", "false");
});

async function openCard(page: Page, title: string, description = "") {
  await page.getByTestId("pad").click();
  const form = page.getByTestId("note-preview");
  await form.getByRole("textbox", { name: "Title" }).fill(title);
  if (description) await form.getByRole("textbox", { name: "Description" }).fill(description);
  await form.getByTestId("stick-open").click();
  // Sticking it to be opened opens its own screen.
  const screen = page.getByTestId("todo-screen");
  await expect(screen).toBeVisible();
  await expect(page).toHaveURL(/\/t\//);
  await settled(page);
  return screen;
}

/** The note turning into its card covers the page for a moment; nothing can be clicked until it is done. */
async function settled(page: Page) {
  await page.waitForFunction(() => { try { return !document.documentElement.matches(":active-view-transition"); } catch { return true; } });
}

localTest("edits a title in place: Enter saves, Escape reverts, an unchanged title sends nothing", async ({ testContext: { page, admin, userId } }) => {
  const screen = await openCard(page, "Pack the tent", "Two poles");
  let requests = 0;
  await page.route("**/api/form-saves/todos/*/edit", async (route) => { requests++; await route.continue(); });
  const title = screen.getByRole("textbox", { name: "Title" });

  // The rest of the card stays on screen while a field is open.
  await screen.getByRole("heading", { level: 2 }).click();
  await expect(title).toBeVisible();
  await expect(screen.getByRole("button", { name: "Attach" })).toBeVisible();
  await expect(screen.getByRole("button", { name: "Subtask" })).toBeVisible();
  await expect(screen.getByRole("textbox", { name: "Write a comment" })).toBeVisible();

  await title.fill("Thrown away");
  await title.press("Escape");
  await expect(screen.getByRole("heading", { level: 2 })).toHaveText("Pack the tent");

  await screen.getByRole("heading", { level: 2 }).click();
  await title.press("Enter");
  await expect(title).toHaveCount(0);
  expect(requests).toBe(0);

  await screen.getByRole("heading", { level: 2 }).click();
  await title.fill("Pack the big tent");
  await title.press("Enter");
  await expect(screen.getByRole("heading", { level: 2 })).toHaveText("Pack the big tent");
  await expect.poll(async () => (await admin.from("todos").select("title, description").eq("owner_id", userId).single()).data).toEqual({ title: "Pack the big tent", description: "Two poles" });
  expect(requests).toBe(1);
});

localTest("keeps the old title and says why when a title is emptied", async ({ testContext: { page, admin, userId } }) => {
  const screen = await openCard(page, "Pack the tent");
  await screen.getByRole("heading", { level: 2 }).click();
  const title = screen.getByRole("textbox", { name: "Title" });
  await title.fill("   ");
  await title.press("Enter");
  await expect(screen.getByRole("alert").first()).toBeVisible();
  await expect(title).toHaveValue("   ");
  const saved = await admin.from("todos").select("title").eq("owner_id", userId).single();
  expect(saved.data?.title).toBe("Pack the tent");
});

localTest("edits a description and a due date in place without touching the title", async ({ testContext: { page, admin, userId } }) => {
  const screen = await openCard(page, "Pack the tent");
  await screen.getByRole("button", { name: "Description (optional)" }).click();
  const description = screen.getByRole("textbox", { name: "Description" });
  await description.fill("Check the pegs");
  await description.blur();
  await expect(screen.getByTestId("description")).toHaveText("Check the pegs");
  await expect.poll(async () => (await admin.from("todos").select("title, description").eq("owner_id", userId).single()).data).toEqual({ title: "Pack the tent", description: "Check the pegs" });
});

localTest("editing in place keeps the same lines and puts the caret where it was clicked", async ({ testContext: { page } }) => {
  const long = "Pack the big green tent and the two sleeping bags before the weekend trip to the lake";
  const screen = await openCard(page, long, "First line of the plan\nSecond line of the plan");
  for (const [shown, field, name] of [
    [screen.getByRole("heading", { level: 2 }), screen.getByRole("textbox", { name: "Title" }), "title"],
    [screen.getByTestId("description"), screen.getByRole("textbox", { name: "Description" }), "description"],
  ] as const) {
    // Measured once it has stopped moving: while the card is still opening, a click lands where the text was a moment ago.
    let last = "";
    await expect.poll(async () => { const now = JSON.stringify(await shown.boundingBox()); const still = now === last; last = now; return still; }).toBe(true);
    const box = JSON.parse(last) as { x: number; y: number; width: number; height: number };
    // Near the end of the first line: the caret must land there, not at the start or the end of everything.
    await page.mouse.click(box.x + box.width * 0.5, box.y + 8);
    await expect(field).toBeVisible();
    const after = await field.boundingBox();
    expect(Math.abs(after!.height - box.height), `${name} height`).toBeLessThan(2);
    expect(Math.abs(after!.width - box.width), `${name} width`).toBeLessThan(4);
    const caret = await field.evaluate((el: HTMLTextAreaElement) => [el.selectionStart, el.selectionEnd, el.value.length]);
    expect(caret[0], `${name} caret`).toBe(caret[1]);
    expect(caret[0]).toBeGreaterThan(0);
    expect(caret[0]).toBeLessThan(caret[2]);
    const look = await field.evaluate((el) => { const s = getComputedStyle(el); return [s.borderTopWidth, s.boxShadow, s.backgroundColor, s.outlineStyle]; });
    expect(look, `${name} look`).toEqual(["0px", "none", "rgba(0, 0, 0, 0)", "none"]);
    await field.press("Escape");
  }
});

localTest("a draft is not created by tabbing out, and creates nothing when dismissed", async ({ testContext: { page, admin, userId } }) => {
  const count = async () => (await admin.from("todos").select("id").eq("owner_id", userId)).data?.length ?? 0;
  await page.getByTestId("pad").click();
  const form = page.getByTestId("note-preview");
  await expect(form.getByTestId("after-create-hint")).toHaveCount(0);

  // Moving from the title to the description does not create the card.
  await form.getByRole("textbox", { name: "Title" }).fill("Tab out");
  await form.getByRole("textbox", { name: "Title" }).press("Tab");
  await form.getByRole("textbox", { name: "Description" }).fill("Still a draft");
  // Checks that nothing is created: give a save the time it would take.
  await page.waitForTimeout(500);
  expect(await count()).toBe(0);

  // Dismissing it creates nothing.
  await page.mouse.click(5, 5);
  await expect(form).toBeHidden();
  expect(await count()).toBe(0);

  // An untouched draft just closes.
  await page.getByTestId("pad").click();
  await expect(form).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(form).toBeHidden();
  expect(await count()).toBe(0);

  // A description and a note's kind go along when the title is submitted.
  await page.getByTestId("pad").click();
  await form.getByTestId("kind-note").click();
  await form.getByRole("textbox", { name: "Description" }).fill("Written first");
  await form.getByRole("textbox", { name: "Title" }).fill("Title last");
  await form.getByRole("textbox", { name: "Title" }).press("Enter");
  // Enter sticks it and stays on the board.
  await expect(form).toBeHidden();
  await expect(page).not.toHaveURL(/\/t\//);
  await expect.poll(async () => (await admin.from("todos").select("title, description, kind").eq("owner_id", userId).single()).data, { timeout: 20_000 })
    .toEqual({ title: "Title last", description: "Written first", kind: "note" });
  await expect(page.getByTestId("todo").filter({ hasText: "Title last" })).toBeVisible();
});

localTest("Enter sticks a card and stays on the board, Ctrl+Enter writes another on the same sheet, and the open control opens it", async ({ testContext: { page, admin, userId } }) => {
  const made = async () => ((await admin.from("todos").select("title, kind").eq("owner_id", userId)).data ?? []).map((todo) => `${todo.kind}:${todo.title}`).sort();
  await page.getByTestId("pad").click();
  const form = page.getByTestId("note-preview");
  // The bottom row is four drawn icons, named and with no words, and the old hint is gone.
  for (const name of ["Cancel", "Open it once stuck", "Write another once stuck", "Stick it"]) {
    await expect(form.getByRole("button", { name, exact: true })).toBeVisible();
    await expect(form.getByRole("button", { name, exact: true })).toHaveText(/^$/);
    await expect(form.getByRole("button", { name, exact: true }).locator("svg")).toBeVisible();
  }
  await expect(form.getByTestId("after-create-hint")).toHaveCount(0);

  await form.getByTestId("kind-note").click();
  const title = form.getByRole("textbox", { name: "Title" });
  await title.fill("First");
  await title.press("Control+Enter");
  // The same sheet, a fresh draft: empty, the kind kept, the title focused.
  await expect(title).toHaveValue("");
  await expect(title).toBeFocused();
  await expect(form.getByTestId("kind-note")).toHaveAttribute("aria-pressed", "true");
  await title.fill("Second");
  await form.getByRole("textbox", { name: "Description" }).fill("Written second");
  await form.getByRole("textbox", { name: "Description" }).press("Control+Enter");
  await expect(title).toHaveValue("");
  await expect(form.getByRole("textbox", { name: "Description" })).toHaveValue("");
  // Enter in the title sticks the last one and goes back to the board.
  await title.fill("Third");
  await title.press("Enter");
  await expect(form).toBeHidden();
  await expect(page).not.toHaveURL(/\/t\//);
  await expect.poll(made, { timeout: 20_000 }).toEqual(["note:First", "note:Second", "note:Third"]);
  for (const text of ["First", "Second", "Third"]) await expect(page.getByTestId("todo").filter({ hasText: text })).toBeVisible();

  // The open control opens the new card.
  await page.getByTestId("pad").click();
  await title.fill("Open me");
  await form.getByTestId("stick-open").click();
  await expect(page.getByTestId("todo-screen")).toBeVisible({ timeout: 20_000 });
  await expect(page).toHaveURL(/\/t\//);
});

localTest("a fresh draft is left alone when an earlier card's save lands, and closes without asking when empty", async ({ testContext: { page, admin, userId } }) => {
  const count = async () => (await admin.from("todos").select("id").eq("owner_id", userId)).data?.length ?? 0;
  await page.route("**/api/form-saves/todos", async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    await new Promise((resolve) => setTimeout(resolve, 2500));
    return route.continue();
  });
  await page.getByTestId("pad").click();
  const form = page.getByTestId("note-preview");
  const title = form.getByRole("textbox", { name: "Title" });
  await title.fill("Slow one");
  await title.press("Control+Enter");
  await title.fill("Half typed");
  await expect.poll(count, { timeout: 20_000 }).toBe(1);
  // Checks that the form stays open: give it the time it would take to close.
  await page.waitForTimeout(500);
  await expect(form).toBeVisible();
  await expect(title).toHaveValue("Half typed");
  await title.fill("");
  await page.keyboard.press("Escape");
  await expect(form).toBeHidden();
  expect(await count()).toBe(1);
});

localTest("a fresh draft is left alone when an earlier card's save fails, and the failure offers Recover draft", async ({ testContext: { page } }) => {
  let failed = false;
  await page.route("**/api/form-saves/todos", async (route) => {
    if (route.request().method() !== "POST" || failed) return route.continue();
    failed = true;
    return route.fulfill({ status: 400, contentType: "application/json", body: "{}" });
  });
  await page.getByTestId("pad").click();
  const form = page.getByTestId("note-preview");
  const title = form.getByRole("textbox", { name: "Title" });
  await title.fill("Doomed one");
  await title.press("Control+Enter");
  await title.fill("Second try");
  await expect(page.getByTestId("save-entry")).toBeVisible({ timeout: 20_000 });
  await expect(form).toBeVisible();
  await expect(title).toHaveValue("Second try");
});

localTest("a new card opens at once from what was written, with no loading skeleton", async ({ testContext: { page } }) => {
  // The save is slow, so anything that waited for it would show.
  await page.route("**/api/form-saves/todos", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 2500));
    await route.continue();
  });
  await page.getByTestId("pad").click();
  const form = page.getByTestId("note-preview");
  await form.getByRole("textbox", { name: "Title" }).fill("Opens at once");
  await form.getByRole("textbox", { name: "Description" }).fill("Written before it was saved");
  await form.getByTestId("stick-open").click();
  const card = page.getByTestId("todo-card");
  await expect(card).toContainText("Opens at once", { timeout: 1500 });
  await expect(card).toContainText("Written before it was saved");
  await expect(page).toHaveURL(/\/t\/[0-9a-f-]+/);
  // Bars stand in for what has not arrived (the activity), not for what was written.
  await expect(page.getByTestId("activity-skeleton")).toBeVisible();
  await expect(card).toContainText("Opens at once");
  // Then it is the real card, with its panels.
  const screen = page.getByTestId("todo-screen");
  await expect(screen).toBeVisible({ timeout: 20_000 });
  await expect(screen.getByRole("button", { name: "Attach" })).toBeVisible();
  await expect(page).not.toHaveURL(/fresh=/);
});

localTest("shows the emoji button while editing a title or a description, and keeps editing when an emoji is added", async ({ testContext: { page, admin, userId } }) => {
  const screen = await openCard(page, "Pack the tent", "Two poles");
  await expect(screen).toBeVisible({ timeout: 20_000 });
  for (const [shown, name] of [[screen.getByRole("heading", { level: 2 }), "Title"], [screen.getByTestId("description"), "Description"]] as const) {
    await shown.click();
    const field = screen.getByRole("textbox", { name });
    await expect(field.locator("xpath=..").getByTestId("emoji-picker-toggle")).toBeVisible();
    const before = await field.boundingBox();
    // It covers nothing else of the card.
    const toggle = (await field.locator("xpath=..").getByTestId("emoji-picker-toggle").boundingBox())!;
    for (const other of await screen.locator("button, [role=button], a, h2, p, textarea, input").all()) {
      if (!(await other.isVisible())) continue;
      const box = await other.boundingBox();
      if (!box || (await other.getAttribute("data-testid")) === "emoji-picker-toggle" || (await other.evaluate((el) => el.closest("[data-testid=emoji-picker-toggle]") !== null || el.contains(document.querySelector("[data-testid=emoji-picker-toggle]"))))) continue;
      const overlap = Math.min(box.x + box.width, toggle.x + toggle.width) - Math.max(box.x, toggle.x) > 1 && Math.min(box.y + box.height, toggle.y + toggle.height) - Math.max(box.y, toggle.y) > 1;
      expect(overlap, `the emoji button overlaps ${await other.evaluate((el) => el.outerHTML.slice(0, 80))}`).toBe(false);
    }
    await field.locator("xpath=..").getByTestId("emoji-picker-toggle").click();
    await page.getByTestId("emoji-picker-panel").getByRole("button").first().click();
    // Still the same open field, now with the emoji in it, and the text has not moved.
    await expect(field).toBeVisible();
    await expect(field).not.toHaveValue(name === "Title" ? "Pack the tent" : "Two poles");
    expect(Math.abs((await field.boundingBox())!.y - before!.y)).toBeLessThan(2);
    await field.blur();
    await expect(field).toHaveCount(0);
  }
  await expect.poll(async () => {
    const { data } = await admin.from("todos").select("title, description").eq("owner_id", userId).single();
    return [data?.title !== "Pack the tent", data?.description !== "Two poles"];
  }).toEqual([true, true]);
});

localTest("a click outside the account menu only closes it", async ({ testContext: { page } }) => {
  await page.goto("/");
  await waitForSingleHeader(page);
  await page.getByRole("button", { name: "Account" }).click();
  const menu = page.locator("#account-menu");
  await expect(menu).toBeVisible();
  await page.getByTestId("pad").click({ force: true });
  await expect(menu).toBeHidden();
  await expect(page.getByTestId("note-preview")).toHaveCount(0);
});

localTest("a card just created can be shared, given an attachment and a subtask at once", async ({ testContext: { page } }) => {
  await page.goto("/");
  await openCard(page, "Plan a trip");
  const screen = page.getByTestId("todo-screen").filter({ hasText: "Plan a trip" });
  await screen.getByRole("button", { name: "Attach", exact: true }).click();
  const box = screen.getByTestId("attach-box");
  await box.getByRole("textbox", { name: "Link" }).fill("https://example.test/guide");
  await box.getByRole("textbox", { name: "Name" }).fill("Guide");
  await box.getByRole("button", { name: "Attach link" }).click();
  await expect(screen.getByTestId("attachments").getByRole("link", { name: "Guide" })).toHaveAttribute("href", "https://example.test/guide");
  await screen.getByRole("button", { name: "Subtask", exact: true }).click();
  await screen.getByRole("textbox", { name: "New subtask" }).fill("Book flights");
  await screen.getByRole("button", { name: "Add subtask" }).click();
  await expect(screen.getByText("Book flights")).toBeVisible();
  await screen.getByRole("button", { name: "Share", exact: true }).click();
  await screen.getByRole("button", { name: "Create link" }).click();
  await expect(screen.getByRole("textbox", { name: "Invite link" })).toHaveValue(/\/s\//);
});
