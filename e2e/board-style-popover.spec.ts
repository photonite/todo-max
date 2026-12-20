import { randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";
import { localSessionCookies } from "./local-session";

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
    const email = `board-style-${randomUUID()}@example.test`;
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
  await page.getByTestId("board-title").hover();
});

localTest("closes the board style popover without closing Add Board", async ({ testContext: { page } }) => {
  await page.getByTestId("board-add").click();
  const form = page.getByTestId("add-board");
  const toggle = page.getByTestId("board-style-toggle");
  const panel = page.getByTestId("board-style-panel");
  const close = form.getByRole("button", { name: "Close" });
  await expect(form).toBeVisible();
  const [toggleTop, closeTop] = await Promise.all([
    toggle.evaluate((button) => button.getBoundingClientRect().top),
    close.evaluate((button) => button.getBoundingClientRect().top),
  ]);
  expect(Math.abs(toggleTop - closeTop)).toBeLessThan(1);

  await toggle.click();
  await expect(panel).toBeVisible();
  const panelHeight = await panel.evaluate((element) => element.getBoundingClientRect().height);
  expect(panelHeight).toBeLessThan(260);
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(form).toBeVisible();

  await toggle.click();
  await expect(panel).toBeVisible();
  await form.getByRole("heading", { name: "New board" }).click();
  await expect(panel).toBeHidden();
  await expect(form).toBeVisible();
});

localTest("outside clicks dismiss board pickers without activating controls behind them", async ({ testContext: { page } }) => {
  await page.getByTestId("board-add").click();
  const form = page.getByTestId("add-board");
  const style = form.getByTestId("board-style-panel");
  const emoji = form.getByTestId("emoji-picker-panel");
  const close = form.getByRole("button", { name: "Close" });
  await close.evaluate((button) => {
    for (const type of ["pointerdown", "pointerup", "click"]) {
      button.addEventListener(type, () => button.setAttribute(`data-received-${type}`, "true"));
    }
  });

  await form.getByTestId("board-style-toggle").click();
  await close.click();
  await expect(style).toBeHidden();
  await expect(form).toBeVisible();
  for (const type of ["pointerdown", "pointerup", "click"]) await expect(close).not.toHaveAttribute(`data-received-${type}`, "true");

  await form.getByTestId("emoji-picker-toggle").click();
  await close.click();
  await expect(emoji).toBeHidden();
  await expect(form).toBeVisible();
  await close.click();
  await expect(form).toBeHidden();
});

localTest("a long press outside a picker does not activate the underlying control", async ({ testContext: { page } }) => {
  await page.getByTestId("board-add").click();
  const form = page.getByTestId("add-board");
  await form.getByTestId("board-style-toggle").click();
  const close = form.getByRole("button", { name: "Close" });
  const bounds = await close.boundingBox();
  if (!bounds) throw new Error("Close button must be visible");
  await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(1200);
  await page.mouse.up();
  await expect(form.getByTestId("board-style-panel")).toBeHidden();
  await expect(form).toBeVisible();
  await close.click();
  await expect(form).toBeHidden();
});

localTest("animates picker entry and exit unless reduced motion is requested", async ({ testContext: { page } }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.getByTestId("board-add").click();
  const form = page.getByTestId("add-board");
  const toggle = form.getByTestId("board-style-toggle");
  const panel = form.getByTestId("board-style-panel");
  await panel.evaluate((element) => {
    element.addEventListener("transitionrun", (event) => {
      if (!(event instanceof TransitionEvent) || event.propertyName !== "opacity") return;
      const state = element.matches(":popover-open") ? "enter" : "leave";
      element.setAttribute(`data-${state}-transition`, "true");
    });
  });
  await toggle.click();
  await expect(panel).toHaveAttribute("data-enter-transition", "true");
  await page.keyboard.press("Escape");
  await expect(panel).toHaveAttribute("data-leave-transition", "true");
  await expect(panel).toBeHidden();

  await page.emulateMedia({ reducedMotion: "reduce" });
  await toggle.click();
  await expect(panel).toBeVisible();
  await expect(panel).toHaveCSS("transition-duration", "0s");
});

localTest("outside clicks dismiss note style and date pickers before changing the form", async ({ testContext: { page } }) => {
  await page.getByTestId("pad").click();
  const form = page.getByTestId("note-preview");
  const note = form.getByTestId("kind-note");
  const todo = form.getByTestId("kind-todo");
  const look = form.getByTestId("look-panel");
  const calendar = form.getByTestId("calendar");

  await todo.click();
  await form.getByTestId("look-toggle").click();
  await note.click();
  await expect(look).toBeHidden();
  await expect(todo).toHaveAttribute("aria-pressed", "true");

  await form.getByRole("textbox", { name: "Title" }).fill("Picker dismissal");
  await form.getByRole("button", { name: "Due date" }).click();
  await form.getByRole("button", { name: "Stick it" }).click();
  await expect(calendar).toBeHidden();
  await expect(form).toBeVisible();
  await note.click();
  await expect(note).toHaveAttribute("aria-pressed", "true");
});

localTest("outside clicks dismiss existing-note style and board pickers", async ({ testContext: { page } }) => {
  await page.getByTestId("board-add").click();
  const boardForm = page.getByTestId("add-board");
  await boardForm.getByTestId("board-name-input").fill(`Picker board ${Date.now()}`);
  await boardForm.getByRole("button", { name: "Add", exact: true }).click();
  await expect(boardForm).toBeHidden();
  await expect(page).toHaveURL(/\/b\//);

  await page.getByRole("button", { name: "New todo" }).click();
  const form = page.getByTestId("note-preview");
  await form.getByRole("textbox", { name: "Title" }).fill("Picker test");
  await form.getByRole("button", { name: "Stick it" }).click();
  const card = page.getByTestId("todo").filter({ hasText: "Picker test" });
  await card.getByTestId("note-link").click();
  const screen = page.getByTestId("todo-screen");
  const kind = screen.getByTestId("kind-button");

  await screen.getByTestId("board-button").click();
  await kind.click();
  await expect(screen.getByTestId("board-menu")).toBeHidden();
  await expect(kind).toBeVisible();

  await screen.getByRole("button", { name: "Style", exact: true }).click();
  await screen.getByRole("button", { name: "Edit", exact: true }).click();
  await expect(screen.getByTestId("style")).toBeHidden();
  await expect(kind).toBeVisible();
});

localTest("shows the emoji picker as a style-matching sheet on mobile", async ({ testContext: { page } }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.getByTestId("board-add").click();
  const form = page.getByTestId("add-board");
  await form.getByTestId("board-style-toggle").click();
  const stylePanel = form.getByTestId("board-style-panel");
  const mobileLayout = await stylePanel.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      width: style.width,
      bottom: style.bottom,
      borderTopLeftRadius: style.borderTopLeftRadius,
      paddingBottom: style.paddingBottom,
    };
  });
  await page.keyboard.press("Escape");
  await form.getByTestId("emoji-picker-toggle").click();
  const emojiPanel = form.getByTestId("emoji-picker-panel");
  await expect(emojiPanel).toBeVisible();
  await expect(emojiPanel).toHaveCSS("width", mobileLayout.width);
  await expect(emojiPanel).toHaveCSS("bottom", mobileLayout.bottom);
  await expect(emojiPanel).toHaveCSS("border-top-left-radius", mobileLayout.borderTopLeftRadius);
  await expect(emojiPanel).toHaveCSS("padding-bottom", mobileLayout.paddingBottom);
  await page.keyboard.press("Escape");
  await expect(form).toBeVisible();

  await page.setViewportSize({ width: 1280, height: 800 });
  const emojiToggle = form.getByTestId("emoji-picker-toggle");
  await emojiToggle.click();
  await expect(emojiPanel).toBeVisible();
  await expect.poll(async () => {
    const toggleBox = await emojiToggle.boundingBox();
    const panelBox = await emojiPanel.boundingBox();
    if (!toggleBox || !panelBox) throw new Error("Picker and trigger must be visible");
    return Math.min(
      Math.abs(panelBox.y + panelBox.height + 6 - toggleBox.y),
      Math.abs(panelBox.y - toggleBox.y - toggleBox.height - 6),
    );
  }).toBeLessThan(8);
  await emojiPanel.getByRole("button", { name: "🙂", exact: true }).click();
  await expect(form.getByTestId("board-name-input")).toHaveValue("🙂");
});

localTest("repositions an open emoji picker when crossing the mobile breakpoint", async ({ testContext: { page } }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.getByTestId("board-add").click();
  const form = page.getByTestId("add-board");
  const picker = form.getByTestId("emoji-picker-panel");
  await form.getByTestId("emoji-picker-toggle").click();
  await expect.poll(() => picker.evaluate((element) => element.style.top)).not.toBe("");

  await page.setViewportSize({ width: 375, height: 812 });
  await expect(picker).toHaveCSS("width", "375px");
  await expect(picker).toHaveCSS("bottom", "0px");
  await expect.poll(() => picker.evaluate((element) => [element.style.top, element.style.left])).toEqual(["", ""]);

  await page.setViewportSize({ width: 1280, height: 800 });
  await expect.poll(() => picker.evaluate((element) => element.style.top)).not.toBe("");
  await expect(picker).toBeVisible();
});

localTest("keeps Add Board style choices in its draft until submission", async ({ testContext: { page } }) => {
  const name = `Style test ${Date.now()}`;
  await page.getByTestId("board-add").click();
  const form = page.getByTestId("add-board");
  const nameInput = form.getByTestId("board-name-input");
  await expect(nameInput).toHaveCSS("border-bottom-style", "solid");
  await nameInput.evaluate((input: HTMLInputElement) => input.blur());
  await expect(nameInput).toHaveCSS("border-bottom-style", "dashed");
  await nameInput.fill(name);
  await page.getByTestId("board-style-toggle").click();
  const panel = page.getByTestId("board-style-panel");

  await panel.getByRole("button", { name: "green", exact: true }).click();
  await panel.getByTestId("surface-cork").click();
  await panel.getByTestId("tint-sage").click();
  await expect(form).toHaveAttribute("data-surface", "cork");
  await expect(form).toHaveAttribute("data-tint", "sage");
  await expect(panel.getByRole("button", { name: "green", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(form.getByTestId("board-preview")).toHaveAttribute("data-surface", "cork");
  await expect(form.getByTestId("board-preview")).toHaveAttribute("data-tint", "sage");

  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(form).toBeVisible();
  await form.getByRole("button", { name: "Add", exact: true }).click();
  const activeFlag = page.locator('[data-testid="board-flag"][aria-current="page"]');
  await expect(page.getByTestId("board-title").filter({ hasText: name })).toHaveAttribute("data-color", "green");
  await expect(activeFlag.locator(".mini")).toHaveAttribute("data-surface", "cork");
  await expect(activeFlag.locator(".mini")).toHaveAttribute("data-tint", "sage");
});

localTest("saves existing board styles immediately without entering name editing", async ({ testContext: { page, admin, userId } }) => {
  await page.getByTestId("board-edit").first().click();
  const editor = page.getByTestId("manage-board");
  await expect(editor).toBeVisible();
  await expect(editor.getByTestId("board-style-toggle")).toBeVisible();
  await expect(editor.getByTestId("board-edit-info")).toBeVisible();
  const [styleTop, closeTop] = await Promise.all([
    editor.getByTestId("board-style-toggle").evaluate((button) => button.getBoundingClientRect().top),
    editor.getByRole("button", { name: "Close" }).evaluate((button) => button.getBoundingClientRect().top),
  ]);
  expect(Math.abs(styleTop - closeTop)).toBeLessThan(1);
  await expect(editor.getByTestId("board-panel-title")).not.toContainText("Board:");

  await editor.getByTestId("board-style-toggle").click();
  const panel = editor.getByTestId("board-style-panel");
  await expect(panel).toBeVisible();
  await panel.getByRole("button", { name: "green", exact: true }).click();
  await panel.getByTestId("surface-cork").click();
  await panel.getByTestId("tint-sage").click();
  await expect(editor).toHaveAttribute("data-surface", "cork");
  await expect(editor).toHaveAttribute("data-tint", "sage");
  await expect(editor.getByTestId("board-preview")).toHaveAttribute("data-surface", "cork");
  await expect.poll(async () => {
    const { data, error } = await admin.from("board_preferences").select("default_color, default_surface, default_surface_tint").eq("user_id", userId).maybeSingle();
    if (error) throw new Error(error.message);
    return data;
  }).toMatchObject({ default_color: "green", default_surface: "cork", default_surface_tint: "sage" });

  await page.reload();
  await page.getByTestId("board-title").hover();
  await expect(page.getByTestId("board-title")).toHaveAttribute("data-color", "green");
  const activeFlag = page.locator('[data-testid="board-flag"][aria-current="page"]');
  await expect(activeFlag.locator(".mini")).toHaveAttribute("data-surface", "cork");
  await expect(activeFlag.locator(".mini")).toHaveAttribute("data-tint", "sage");
});

localTest("edits a board name in its heading and keeps the style control available", async ({ testContext: { page } }) => {
  await page.getByTestId("board-edit").first().click();
  const editor = page.getByTestId("manage-board");

  await editor.getByTestId("board-edit-info").click();
  let nameInput = editor.getByTestId("board-name-input");
  await expect(nameInput).toBeFocused();
  await expect(nameInput).toHaveCSS("border-bottom-style", "solid");
  const enteredName = `Enter edit ${Date.now()}`;
  await nameInput.fill(enteredName);
  await nameInput.press("Enter");
  await editor.getByTestId("board-done").click();
  await page.reload();
  await expect(page.getByTestId("board-title")).toContainText(enteredName);

  await page.getByTestId("board-title").hover();
  await page.getByTestId("board-edit").first().click();
  await editor.getByTestId("board-edit-info").click();
  nameInput = editor.getByTestId("board-name-input");
  const blurredName = `${enteredName} blur edit`;
  await nameInput.fill(blurredName);
  const styleToggle = editor.getByTestId("board-style-toggle");
  await expect(styleToggle).toBeVisible();
  await styleToggle.click();
  await expect(editor.getByTestId("board-style-panel")).toBeVisible();
  await editor.getByTestId("board-done").click();
  await page.reload();
  await expect(page.getByTestId("board-title")).toContainText(blurredName);
});

localTest("restores the board name after an empty edit", async ({ testContext: { page } }) => {
  await page.getByTestId("board-edit").first().click();
  const editor = page.getByTestId("manage-board");
  await editor.getByTestId("board-edit-info").click();
  await editor.getByTestId("board-name-input").fill("   ");
  await editor.getByTestId("board-done").click();
  await expect(editor.getByTestId("board-panel-title")).toHaveAttribute("aria-label", "Focus");
  await expect(editor.getByTestId("board-panel-title")).toContainText("Focus");
});

localTest("closes the board sharing tab from its heading", async ({ testContext: { page } }) => {
  const name = `Sharing close ${Date.now()}`;
  await page.getByTestId("board-add").click();
  const addBoard = page.getByTestId("add-board");
  await addBoard.getByRole("textbox", { name: "New board" }).fill(name);
  await addBoard.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page).toHaveURL(/\/b\//);
  await page.getByTestId("board-title").filter({ hasText: name }).hover();
  await page.getByRole("button", { name: `Manage ${name}`, exact: true }).click();
  await page.getByTestId("board-tab-sharing").click();
  const sharingTab = page.locator('[role="tabpanel"][aria-labelledby="board-tab-sharing"]');
  await expect(sharingTab.getByTestId("board-sharing")).toBeVisible();
  await sharingTab.getByRole("button", { name: "Close" }).click();
  await expect(sharingTab).toBeHidden();
});

localTest("allows a wider board title on desktop and preserves the phone width", async ({ testContext: { page } }) => {
  const title = page.getByTestId("board-title");
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(title).toHaveCSS("max-width", "min(320px, 100%)");
  await page.setViewportSize({ width: 375, height: 812 });
  await expect(title).toHaveCSS("max-width", "min(224px, 100%)");
});
