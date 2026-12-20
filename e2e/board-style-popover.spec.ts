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

localTest("reports an undelivered board invitation after leaving without retaining its link", async ({ testContext: { page } }) => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  let requests = 0;
  await page.route("**/api/form-saves/boards/*/invitations", async (route) => {
    requests++;
    await gate;
    await route.fulfill({ json: { status: "created", path: "/board-invite/not-retained", outcome: "failed" } });
  });
  try {
    await page.getByTestId("board-add").click();
    const add = page.getByTestId("add-board");
    await add.getByTestId("board-name-input").fill("Invitation board");
    await add.getByRole("button", { name: "Add", exact: true }).click();
    await expect(page).toHaveURL(/\/b\//);
    await page.getByTestId("board-title").filter({ hasText: "Invitation board" }).getByTestId("board-title-edit").click();
    await page.getByTestId("board-tab-sharing").click();
    const panel = page.getByTestId("board-sharing");
    await panel.getByRole("combobox", { name: "Email address" }).fill("member@example.test");
    await panel.getByRole("button", { name: "Invite", exact: true }).click();
    await panel.getByRole("button", { name: "Confirm" }).click();
    await expect.poll(() => requests).toBe(1);
    await expect(panel.getByRole("combobox", { name: "Email address" })).toHaveAttribute("readonly");
    await panel.getByRole("button", { name: "Done" }).click();
    const confirm = page.getByRole("dialog", { name: "Leave while saving?" });
    await confirm.getByRole("button", { name: "Stay" }).click();
    await expect(panel).toBeVisible();
    await panel.getByRole("button", { name: "Done" }).click();
    await confirm.getByRole("button", { name: "Leave" }).click();
    await expect(panel).toBeHidden();
    release();
    const status = page.getByRole("complementary", { name: "Save activity" });
    await expect(status).toContainText("Withdraw the invitation and create a new one");
    await expect(page.getByRole("textbox", { name: "Board invitation link" })).toHaveCount(0);
    await expect(status).not.toContainText("not-retained");
    expect(requests).toBe(1);
  } finally {
    release();
  }
});

localTest("recovers a failed board invitation without resubmitting automatically", async ({ testContext: { page } }) => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  let requests = 0;
  await page.route("**/api/form-saves/boards/*/invitations", async (route) => {
    requests++;
    if (requests === 1) {
      await gate;
      await route.fulfill({ status: 403, body: "Rejected" });
    } else await route.fulfill({ json: { status: "created", path: "/board-invite/recovered", outcome: "sent" } });
  });
  try {
    await page.getByTestId("board-add").click();
    const add = page.getByTestId("add-board");
    await add.getByTestId("board-name-input").fill("Recover invitation");
    await add.getByRole("button", { name: "Add", exact: true }).click();
    await expect(page).toHaveURL(/\/b\//);
    await page.getByTestId("board-title").filter({ hasText: "Recover invitation" }).getByTestId("board-title-edit").click();
    await page.getByTestId("board-tab-sharing").click();
    const panel = page.getByTestId("board-sharing");
    await panel.getByRole("combobox", { name: "Email address" }).fill("member@example.test");
    await panel.getByRole("button", { name: "Invite", exact: true }).click();
    await panel.getByRole("button", { name: "Confirm" }).click();
    await expect.poll(() => requests).toBe(1);
    await panel.getByRole("button", { name: "Done" }).click();
    await page.getByRole("dialog", { name: "Leave while saving?" }).getByRole("button", { name: "Leave" }).click();
    release();
    const status = page.getByRole("complementary", { name: "Save activity" });
    await status.getByRole("button", { name: "Recover draft for Invite by email: member@example.test" }).click();
    const recovery = page.getByRole("dialog", { name: "Invite by email" });
    await expect(recovery.getByRole("textbox", { name: "Email address" })).toHaveValue("member@example.test");
    expect(requests).toBe(1);
    await recovery.getByRole("button", { name: "Invite", exact: true }).click();
    await expect(recovery.getByRole("textbox", { name: "Board invitation link" })).toHaveValue(/recovered$/);
    await recovery.getByRole("button", { name: "Done" }).click();
    await expect(recovery).toBeHidden();
    expect(requests).toBe(2);
  } finally {
    release();
  }
});

localTest("warns about an unsent invitation when its displayed link is closed", async ({ testContext: { page } }) => {
  await page.route("**/api/form-saves/boards/*/invitations", async (route) => {
    await route.fulfill({ json: { status: "created", path: "/board-invite/visible-only", outcome: "failed" } });
  });
  await page.getByTestId("board-add").click();
  const add = page.getByTestId("add-board");
  await add.getByTestId("board-name-input").fill("Unsent invitation");
  await add.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page).toHaveURL(/\/b\//);
  await page.getByTestId("board-title").filter({ hasText: "Unsent invitation" }).getByTestId("board-title-edit").click();
  await page.getByTestId("board-tab-sharing").click();
  const panel = page.getByTestId("board-sharing");
  await panel.getByRole("combobox", { name: "Email address" }).fill("member@example.test");
  await panel.getByRole("button", { name: "Invite", exact: true }).click();
  await panel.getByRole("button", { name: "Confirm" }).click();
  await expect(panel.getByRole("textbox", { name: "Board invitation link" })).toHaveValue(/visible-only$/);
  await panel.getByRole("button", { name: "Done" }).click();
  await expect(panel).toBeHidden();
  const status = page.getByRole("complementary", { name: "Save activity" });
  await expect(status).toContainText("If you did not share the link, withdraw the invitation and create a new one");
  await expect(status).not.toContainText("visible-only");
});

localTest("does not deliver a board link to a reopened sharing form", async ({ testContext: { page } }) => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  let requests = 0;
  await page.route("**/api/form-saves/boards/*/link/replace", async (route) => {
    requests++;
    await gate;
    await route.fulfill({ json: { path: "/board-invite/old-link" } });
  });
  try {
    await page.getByTestId("board-add").click();
    const add = page.getByTestId("add-board");
    await add.getByTestId("board-name-input").fill("Link board");
    await add.getByRole("button", { name: "Add", exact: true }).click();
    await expect(page).toHaveURL(/\/b\//);
    await page.getByTestId("board-title").filter({ hasText: "Link board" }).getByTestId("board-title-edit").click();
    await page.getByTestId("board-tab-sharing").click();
    const panel = page.getByTestId("board-sharing");
    await panel.getByRole("button", { name: "Create link" }).click();
    await panel.getByRole("button", { name: "Confirm" }).click();
    await expect.poll(() => requests).toBe(1);
    await panel.getByRole("button", { name: "Done" }).click();
    await page.getByRole("dialog", { name: "Leave while saving?" }).getByRole("button", { name: "Leave" }).click();
    await expect(panel).toBeHidden();
    await page.getByTestId("board-title").filter({ hasText: "Link board" }).getByTestId("board-title-edit").click();
    await page.getByTestId("board-tab-sharing").click();
    release();
    await expect(page.getByRole("complementary", { name: "Save activity" })).toContainText("Replace it to get a new link");
    await expect(page.getByRole("textbox", { name: "Board invitation link" })).toHaveCount(0);
    expect(requests).toBe(1);
  } finally {
    release();
  }
});

localTest("orders rapid board sharing choices while keeping the control usable", async ({ testContext: { page, admin, userId } }) => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  let requests = 0;
  await page.route("**/api/form-saves/boards/*/sharing", async (route) => {
    requests++;
    if (requests === 1) await gate;
    await route.continue();
  });
  try {
    await page.getByTestId("board-add").click();
    const add = page.getByTestId("add-board");
    await add.getByTestId("board-name-input").fill("Together board");
    await add.getByRole("button", { name: "Add", exact: true }).click();
    await expect(page).toHaveURL(/\/b\//);
    const boardId = new URL(page.url()).pathname.split("/").at(-1);
    if (!boardId) throw new Error("Missing board ID");
    await page.getByTestId("board-title").filter({ hasText: "Together board" }).getByTestId("board-title-edit").click();
    await page.getByTestId("board-tab-sharing").click();
    const panel = page.getByTestId("board-sharing");
    await panel.getByRole("button", { name: "Create link" }).click();
    await panel.getByRole("button", { name: "Confirm" }).click();
    await expect(panel.getByRole("textbox", { name: "Board invitation link" })).toBeVisible();
    const order = panel.getByTestId("board-together-order");
    await order.check();
    await expect.poll(() => requests).toBe(1);
    await order.uncheck();
    await expect(order).toBeEnabled();
    expect(requests).toBe(1);
    await panel.getByRole("button", { name: "Done" }).click();
    await page.getByRole("dialog", { name: "Leave while saving?" }).getByRole("button", { name: "Leave" }).click();
    release();
    await expect.poll(async () => {
      const { data, error } = await admin.from("boards").select("share_order").eq("id", boardId).eq("user_id", userId).single();
      if (error) throw new Error(error.message);
      return requests === 2 && data.share_order === false;
    }).toBe(true);
  } finally {
    release();
  }
});

localTest("warns before discarding an invitation draft while a board link is saving", async ({ testContext: { page } }) => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  let requests = 0;
  await page.route("**/api/form-saves/boards/*/link/replace", async (route) => {
    requests++;
    await gate;
    await route.fulfill({ json: { path: "/board-invite/link" } });
  });
  try {
    await page.getByTestId("board-add").click();
    const add = page.getByTestId("add-board");
    await add.getByTestId("board-name-input").fill("Mixed sharing");
    await add.getByRole("button", { name: "Add", exact: true }).click();
    await expect(page).toHaveURL(/\/b\//);
    await page.getByTestId("board-title").filter({ hasText: "Mixed sharing" }).getByTestId("board-title-edit").click();
    await page.getByTestId("board-tab-sharing").click();
    const panel = page.getByTestId("board-sharing");
    await panel.getByRole("button", { name: "Create link" }).click();
    await panel.getByRole("button", { name: "Confirm" }).click();
    await expect.poll(() => requests).toBe(1);
    const email = panel.getByRole("combobox", { name: "Email address" });
    await email.fill("draft@example.test");
    await panel.getByRole("button", { name: "Done" }).click();
    const confirm = page.getByRole("dialog", { name: "Leave while saving?" });
    await expect(confirm).toContainText("other unsaved changes will be discarded");
    await confirm.getByRole("button", { name: "Stay" }).click();
    await expect(email).toHaveValue("draft@example.test");
    await panel.getByRole("button", { name: "Done" }).click();
    await confirm.getByRole("button", { name: "Leave and discard changes" }).click();
    release();
    await expect(panel).toBeHidden();
  } finally {
    release();
  }
});

localTest("keeps a failed board sharing action visible after leaving", async ({ testContext: { page } }) => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  let requests = 0;
  await page.route("**/api/form-saves/boards/*/link/disable", async (route) => {
    requests++;
    await gate;
    await route.fulfill({ status: 403, body: "Rejected" });
  });
  try {
    await page.getByTestId("board-add").click();
    const add = page.getByTestId("add-board");
    await add.getByTestId("board-name-input").fill("Sharing action");
    await add.getByRole("button", { name: "Add", exact: true }).click();
    await expect(page).toHaveURL(/\/b\//);
    await page.getByTestId("board-title").filter({ hasText: "Sharing action" }).getByTestId("board-title-edit").click();
    await page.getByTestId("board-tab-sharing").click();
    let panel = page.getByTestId("board-sharing");
    await panel.getByRole("button", { name: "Create link" }).click();
    await panel.getByRole("button", { name: "Confirm" }).click();
    await expect(panel.getByRole("textbox", { name: "Board invitation link" })).toBeVisible();
    await panel.getByRole("button", { name: "Done" }).click();
    await page.getByTestId("board-title").filter({ hasText: "Sharing action" }).getByTestId("board-title-edit").click();
    await page.getByTestId("board-tab-sharing").click();
    panel = page.getByTestId("board-sharing");
    await panel.getByRole("button", { name: "Turn off link" }).click();
    await expect.poll(() => requests).toBe(1);
    await expect(panel.getByRole("button", { name: "Turn off link" })).toBeDisabled();
    await panel.getByRole("button", { name: "Done" }).click();
    await page.getByRole("dialog", { name: "Leave while saving?" }).getByRole("button", { name: "Leave" }).click();
    release();
    const status = page.getByRole("complementary", { name: "Save activity" });
    await expect(status).toContainText("Turn off link");
    await expect(status).toContainText("Couldn’t do that");
    expect(requests).toBe(1);
  } finally {
    release();
  }
});

localTest("does not automatically retry an uncertain board invitation", async ({ testContext: { page } }) => {
  let requests = 0;
  await page.route("**/api/form-saves/boards/*/invitations", async (route) => {
    requests++;
    await route.abort("connectionreset");
  });
  await page.getByTestId("board-add").click();
  const add = page.getByTestId("add-board");
  await add.getByTestId("board-name-input").fill("Uncertain invitation");
  await add.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page).toHaveURL(/\/b\//);
  await page.getByTestId("board-title").filter({ hasText: "Uncertain invitation" }).getByTestId("board-title-edit").click();
  await page.getByTestId("board-tab-sharing").click();
  const panel = page.getByTestId("board-sharing");
  await panel.getByRole("combobox", { name: "Email address" }).fill("member@example.test");
  await panel.getByRole("button", { name: "Invite", exact: true }).click();
  await panel.getByRole("button", { name: "Confirm" }).click();
  await expect(panel.getByText("Outcome unknown. Check before trying again.").first()).toBeVisible();
  await panel.getByRole("button", { name: "Done" }).click();
  await page.getByRole("dialog", { name: "Leave while saving?" }).getByRole("button", { name: "Leave" }).click();
  const status = page.getByRole("complementary", { name: "Save activity" });
  await expect(status).toContainText("Outcome unknown. Check before trying again.");
  await expect(status.getByRole("button", { name: /Recover draft for Invite by email/ })).toHaveCount(0);
  expect(requests).toBe(1);
});

for (const item of [
  { mode: "comment", path: "comments", input: "Write a comment", submit: "Send", text: "Recovered comment" },
  { mode: "todo", path: "subtasks", input: "New subtask", submit: "Add subtask", text: "Recovered subtask" },
  { mode: "note", path: "subtasks", input: "New note", submit: "Add note", text: "Recovered subnote" },
] as const) {
  localTest(`recovers a failed ${item.mode} composer after leaving`, async ({ testContext: { page } }) => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    let requests = 0;
    await page.route(`**/api/form-saves/todos/*/${item.path}`, async (route) => {
      requests++;
      if (requests === 1) {
        await gate;
        await route.fulfill({ status: 403, body: "Rejected" });
      } else await route.continue();
    });
    try {
      await page.getByTestId("pad").click();
      const form = page.getByTestId("note-preview");
      await form.getByRole("textbox", { name: "Title" }).fill(`Parent ${item.mode}`);
      await form.getByRole("button", { name: "Stick it" }).click();
      await page.getByTestId("todo").filter({ hasText: `Parent ${item.mode}` }).getByTestId("note-link").click();
      const screen = page.getByTestId("todo-screen");
      if (item.mode === "todo") await screen.getByRole("button", { name: "Subtask", exact: true }).click();
      if (item.mode === "note") await screen.getByTestId("add-subnote").click();
      const input = screen.getByRole("textbox", { name: item.input });
      await input.fill(item.text);
      await screen.getByRole("button", { name: item.submit, exact: true }).click();
      await expect.poll(() => requests).toBe(1);
      await expect(input).toHaveAttribute("readonly");
      await expect(screen.getByRole("button", { name: item.submit, exact: true })).toBeDisabled();
      await page.mouse.click(5, 5);
      await page.getByRole("dialog", { name: "Leave while saving?" }).getByRole("button", { name: "Leave" }).click();
      await expect(page).toHaveURL("/");
      release();
      const status = page.getByRole("complementary", { name: "Save activity" });
      await status.getByRole("button", { name: `Recover draft for ${item.submit}: ${item.text}` }).click();
      const recovery = page.getByRole("dialog", { name: item.input });
      await expect(recovery.getByRole("textbox", { name: item.input })).toHaveValue(item.text);
      expect(requests).toBe(1);
      await recovery.getByRole("button", { name: item.submit, exact: true }).click();
      await expect(recovery).toBeHidden();
      await page.getByTestId("todo").filter({ hasText: `Parent ${item.mode}` }).getByTestId("note-link").click();
      await expect(page.getByTestId("todo-screen")).toContainText(item.text);
      expect(requests).toBe(2);
    } finally {
      release();
    }
  });
}

localTest("recovers both fields of a failed attachment after leaving", async ({ testContext: { page } }) => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  let requests = 0;
  await page.route("**/api/form-saves/todos/*/attachments", async (route) => {
    requests++;
    if (requests === 1) {
      await gate;
      await route.fulfill({ status: 403, body: "Rejected" });
    } else await route.continue();
  });
  try {
    await page.getByTestId("pad").click();
    const form = page.getByTestId("note-preview");
    await form.getByRole("textbox", { name: "Title" }).fill("Attachment parent");
    await form.getByRole("button", { name: "Stick it" }).click();
    await page.getByTestId("todo").filter({ hasText: "Attachment parent" }).getByTestId("note-link").click();
    const screen = page.getByTestId("todo-screen");
    await screen.getByRole("button", { name: "Attach", exact: true }).click();
    const box = screen.getByTestId("attach-box");
    await box.getByRole("textbox", { name: "Link" }).fill("https://example.test/reference");
    await box.getByRole("textbox", { name: "Name" }).fill("Reference name");
    await box.getByRole("button", { name: "Attach link" }).click();
    await expect.poll(() => requests).toBe(1);
    await expect(box.getByRole("textbox", { name: "Link" })).toHaveAttribute("readonly");
    await expect(box.getByRole("button", { name: "Subtask" })).toBeDisabled();
    await page.mouse.click(5, 5);
    await page.getByRole("dialog", { name: "Leave while saving?" }).getByRole("button", { name: "Leave" }).click();
    await expect(page).toHaveURL("/");
    release();
    const status = page.getByRole("complementary", { name: "Save activity" });
    await status.getByRole("button", { name: "Recover draft for Attach link: Reference name" }).click();
    const recovery = page.getByRole("dialog", { name: "Attach link" });
    await expect(recovery.getByRole("textbox", { name: "Link" })).toHaveValue("https://example.test/reference");
    await expect(recovery.getByRole("textbox", { name: "Name" })).toHaveValue("Reference name");
    expect(requests).toBe(1);
    await recovery.getByRole("button", { name: "Attach link" }).click();
    await expect(recovery).toBeHidden();
    await page.getByTestId("todo").filter({ hasText: "Attachment parent" }).getByTestId("note-link").click();
    await expect(page.getByTestId("attachments").getByRole("link", { name: "Reference name" })).toHaveAttribute("href", "https://example.test/reference");
    expect(requests).toBe(2);
  } finally {
    release();
  }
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

localTest("keeps the original description version while editing a note", async ({ testContext: { page, admin, userId } }) => {
  await page.getByTestId("pad").click();
  const form = page.getByTestId("note-preview");
  await form.getByRole("textbox", { name: "Title" }).fill("Versioned note");
  await form.getByRole("textbox", { name: "Description" }).fill("Original");
  await form.getByRole("button", { name: "Stick it" }).click();
  const card = page.getByTestId("todo").filter({ hasText: "Versioned note" });
  await card.getByTestId("note-link").click();
  const screen = page.getByTestId("todo-screen");
  await screen.getByRole("button", { name: "Edit", exact: true }).click();
  await screen.getByRole("textbox", { name: "Description" }).fill("My edit");
  const { data: todo, error: readError } = await admin.from("todos").select("id").eq("owner_id", userId).eq("title", "Versioned note").single();
  if (readError) throw readError;
  const { error: updateError } = await admin.from("todos").update({ description: "Other edit" }).eq("id", todo.id);
  if (updateError) throw updateError;
  await screen.getByRole("button", { name: "Save", exact: true }).click();
  await expect(screen.getByTestId("conflict")).toContainText("Other edit");
  await expect(screen.getByRole("textbox", { name: "Description" })).toHaveValue("My edit");
  await screen.getByRole("button", { name: "Save", exact: true }).click();
  await expect(screen.getByTestId("description")).toHaveText("My edit");
});

localTest("recovers every new-note field after leaving a failed save", async ({ testContext: { page } }) => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  let requests = 0;
  await page.route("**/api/form-saves/todos", async (route) => {
    requests++;
    if (requests === 1) {
      await gate;
      await route.fulfill({ json: { error: "Note was not saved" } });
    } else await route.continue();
  });
  try {
    await page.getByTestId("pad").click();
    const form = page.getByTestId("note-preview");
    await form.getByRole("textbox", { name: "Title" }).fill("Recoverable note");
    await form.getByRole("textbox", { name: "Description" }).fill("Keep this description");
    await form.getByRole("button", { name: "Due date" }).click();
    await form.getByTestId("calendar").getByRole("button", { name: "Tomorrow" }).click();
    const due = await form.locator('input[name="dueDate"]').inputValue();
    await form.getByTestId("look-toggle").click();
    const look = form.getByTestId("look-panel");
    await look.getByRole("button", { name: "pink", exact: true }).click();
    await look.getByRole("button", { name: "hearts", exact: true }).click();
    await look.getByRole("button", { name: "large", exact: true }).click();
    await look.getByRole("button", { name: "marker", exact: true }).click();
    await page.keyboard.press("Escape");
    await form.getByRole("button", { name: "Stick it" }).click();
    await expect(form.getByRole("textbox", { name: "Title" })).toBeDisabled();
    await expect(form.getByTestId("look-toggle")).toBeDisabled();
    await form.getByRole("button", { name: "Cancel" }).click();
    const confirm = page.getByRole("dialog", { name: "Leave while saving?" });
    await confirm.getByRole("button", { name: "Leave" }).click();
    await expect(form).toBeHidden();
    release();
    const status = page.getByRole("complementary", { name: "Save activity" });
    await expect(status).toContainText("Note was not saved");
    await status.getByRole("button", { name: "Recover draft for Stick it: Recoverable note" }).click();
    await expect(form.getByRole("textbox", { name: "Title" })).toHaveValue("Recoverable note");
    await expect(form.getByRole("textbox", { name: "Description" })).toHaveValue("Keep this description");
    await expect(form.locator('input[name="dueDate"]')).toHaveValue(due);
    await expect(form.getByTestId("kind-todo")).toHaveAttribute("aria-pressed", "true");
    await expect(form).toHaveAttribute("data-color", "pink");
    await expect(form).toHaveAttribute("data-paper", "hearts");
    await form.getByTestId("look-toggle").click();
    await expect(look.getByRole("button", { name: "large", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(look.getByRole("button", { name: "marker", exact: true })).toHaveAttribute("aria-pressed", "true");
    await page.keyboard.press("Escape");
    expect(requests).toBe(1);
    await form.getByRole("button", { name: "Stick it" }).click();
    await expect(page.getByTestId("todo").filter({ hasText: "Recoverable note" })).toBeVisible();
    expect(requests).toBe(2);
  } finally {
    release();
  }
});

localTest("recovers a failed note edit after confirming mixed pending and draft work", async ({ testContext: { page } }) => {
  await page.getByTestId("pad").click();
  const create = page.getByTestId("note-preview");
  await create.getByRole("textbox", { name: "Title" }).fill("Original note");
  await create.getByRole("textbox", { name: "Description" }).fill("Original description");
  await create.getByRole("button", { name: "Stick it" }).click();
  await page.getByTestId("todo").filter({ hasText: "Original note" }).getByTestId("note-link").click();
  const screen = page.getByTestId("todo-screen");
  await screen.getByRole("textbox", { name: "Write a comment" }).fill("Unsubmitted comment");
  await screen.getByRole("button", { name: "Edit", exact: true }).click();
  await screen.getByRole("textbox", { name: "Title" }).fill("Edited note");
  await screen.getByRole("textbox", { name: "Description" }).fill("Edited description");

  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  let requests = 0;
  await page.route("**/api/form-saves/todos/*/edit", async (route) => {
    requests++;
    if (requests === 1) {
      await gate;
      await route.fulfill({ json: { error: "Edit was not saved" } });
    } else await route.continue();
  });
  try {
    await screen.getByRole("button", { name: "Save", exact: true }).click();
    await expect(screen.getByRole("textbox", { name: "Title" })).toBeDisabled();
    await page.mouse.click(5, 5);
    const confirm = page.getByRole("dialog", { name: "Leave while saving?" });
    await expect(confirm).toContainText("other unsaved changes will be discarded");
    await confirm.getByRole("button", { name: "Stay" }).click();
    await expect(screen).toBeVisible();
    await page.mouse.click(5, 5);
    await confirm.getByRole("button", { name: "Leave and discard changes" }).click();
    await expect(page).toHaveURL("/");
    release();
    const status = page.getByRole("complementary", { name: "Save activity" });
    await expect(status).toContainText("Edit was not saved");
    await status.getByRole("button", { name: "Recover draft for Save: Edited note" }).click();
    const recovery = page.getByRole("dialog", { name: "Edit", exact: true });
    await expect(recovery.getByRole("textbox", { name: "Title" })).toHaveValue("Edited note");
    await expect(recovery.getByRole("textbox", { name: "Description" })).toHaveValue("Edited description");
    expect(requests).toBe(1);
    await recovery.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByTestId("todo").filter({ hasText: "Edited note" })).toBeVisible();
    expect(requests).toBe(2);
  } finally {
    release();
  }
});

localTest("continues a note save independently after departure without duplicate submission", async ({ testContext: { page } }) => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  let sent!: () => void;
  const started = new Promise<void>((resolve) => { sent = resolve; });
  let requests = 0;
  await page.route("**/api/form-saves/todos", async (route) => {
    requests++;
    const response = await route.fetch();
    sent();
    await gate;
    await route.fulfill({ response });
  });
  try {
    await page.getByTestId("pad").click();
    const form = page.getByTestId("note-preview");
    await form.getByRole("textbox", { name: "Title" }).fill("Background note");
    await form.getByRole("button", { name: "Stick it" }).click();
    await started;
    await form.evaluate((element) => element.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
    await form.getByRole("button", { name: "Cancel" }).click();
    await page.getByRole("dialog", { name: "Leave while saving?" }).getByRole("button", { name: "Leave" }).click();
    await page.getByTestId("board-title").hover();
    await page.getByTestId("board-add").click();
    const other = page.getByTestId("add-board");
    await other.getByTestId("board-name-input").fill("Independent draft");
    release();
    await expect(other).toBeVisible();
    await expect(other.getByTestId("board-name-input")).toHaveValue("Independent draft");
    await expect(page).toHaveURL("/");
    await other.getByRole("button", { name: "Close" }).click();
    await expect(page.getByTestId("todo").filter({ hasText: "Background note" })).toBeVisible();
    expect(requests).toBe(1);
  } finally {
    release();
  }
});

localTest("keeps a rejected note editable and recovers its kind without resubmitting", async ({ testContext: { page } }) => {
  let requests = 0;
  await page.route("**/api/form-saves/todos", async (route) => {
    requests++;
    await route.continue();
  });
  await page.getByTestId("pad").click();
  const form = page.getByTestId("note-preview");
  await form.getByTestId("kind-note").click();
  await form.getByRole("textbox", { name: "Description" }).fill("Keep this note");
  await form.getByRole("button", { name: "Stick it" }).click();
  await expect(form.getByRole("alert")).toContainText("Enter a title.");
  await expect(form.getByRole("textbox", { name: "Title" })).toBeEnabled();
  await form.getByRole("button", { name: "Cancel" }).click();
  const status = page.getByRole("complementary", { name: "Save activity" });
  await status.getByRole("button", { name: /Recover draft for Stick it:/ }).click();
  await expect(form.getByTestId("kind-note")).toHaveAttribute("aria-pressed", "true");
  await expect(form.getByRole("textbox", { name: "Description" })).toHaveValue("Keep this note");
  expect(requests).toBe(1);
  await form.getByRole("textbox", { name: "Title" }).fill("Recovered note");
  await form.getByRole("button", { name: "Stick it" }).click();
  await expect(page.getByTestId("todo").filter({ hasText: "Recovered note" })).toBeVisible();
  expect(requests).toBe(2);
});

localTest("keeps the note screen open when an edit completes after leaving the form", async ({ testContext: { page } }) => {
  await page.getByTestId("pad").click();
  const create = page.getByTestId("note-preview");
  await create.getByRole("textbox", { name: "Title" }).fill("Before edit");
  await create.getByRole("button", { name: "Stick it" }).click();
  await page.getByTestId("todo").filter({ hasText: "Before edit" }).getByTestId("note-link").click();
  const screen = page.getByTestId("todo-screen");
  await expect(page).toHaveURL(/\/t\//);
  const destination = page.url();
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  let sent!: () => void;
  const started = new Promise<void>((resolve) => { sent = resolve; });
  let requests = 0;
  await page.route("**/api/form-saves/todos/*/edit", async (route) => {
    requests++;
    const response = await route.fetch();
    sent();
    await gate;
    await route.fulfill({ response });
  });
  try {
    await screen.getByRole("button", { name: "Edit", exact: true }).click();
    await screen.getByRole("textbox", { name: "Title" }).fill("After edit");
    await screen.getByRole("button", { name: "Save", exact: true }).click();
    await started;
    await screen.locator("form").evaluate((element) => element.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
    await screen.getByRole("button", { name: "Cancel" }).click();
    await page.getByRole("dialog", { name: "Leave while saving?" }).getByRole("button", { name: "Leave" }).click();
    await expect(screen.getByRole("textbox", { name: "Title" })).toHaveCount(0);
    await expect(screen.getByRole("button", { name: "Edit", exact: true })).toBeDisabled();
    release();
    await expect(screen).toContainText("After edit");
    await expect(screen.getByRole("button", { name: "Edit", exact: true })).toBeEnabled();
    await expect(page).toHaveURL(destination);
    expect(requests).toBe(1);
  } finally {
    release();
  }
});

localTest("does not interrupt a closing note when its edit finishes during the animation", async ({ testContext: { page } }) => {
  await page.getByTestId("pad").click();
  const create = page.getByTestId("note-preview");
  await create.getByRole("textbox", { name: "Title" }).fill("Closing note");
  await create.getByRole("button", { name: "Stick it" }).click();
  await page.getByTestId("todo").filter({ hasText: "Closing note" }).getByTestId("note-link").click();
  await expect(page).toHaveURL(/\/t\//);
  const screen = page.getByTestId("todo-screen");
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  let sent!: () => void;
  const started = new Promise<void>((resolve) => { sent = resolve; });
  await page.route("**/api/form-saves/todos/*/edit", async (route) => {
    const response = await route.fetch();
    sent();
    await gate;
    await route.fulfill({ response });
  });
  try {
    await screen.getByRole("button", { name: "Edit", exact: true }).click();
    await screen.getByRole("textbox", { name: "Title" }).fill("Saved while closing");
    await screen.getByRole("button", { name: "Save", exact: true }).click();
    await started;
    await page.mouse.click(5, 5);
    await page.getByRole("dialog", { name: "Leave while saving?" }).getByRole("button", { name: "Leave" }).click();
    release();
    await expect(page).toHaveURL("/");
    await expect(page.getByTestId("todo").filter({ hasText: "Saved while closing" })).toBeVisible();
  } finally {
    release();
  }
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

localTest("recovers a failed board draft after leaving a pending save", async ({ testContext: { page } }) => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  let requests = 0;
  await page.route("**/api/form-saves/boards", async (route) => {
    requests++;
    await gate;
    await route.fulfill({ json: { error: "Board was not saved" } });
  });

  await page.getByTestId("board-add").click();
  const form = page.getByTestId("add-board");
  await form.getByTestId("board-name-input").fill("Recover this board");
  await form.getByTestId("board-style-toggle").click();
  await form.getByTestId("board-style-panel").getByRole("button", { name: "green", exact: true }).click();
  await form.getByTestId("surface-cork").click();
  await form.getByTestId("tint-sage").click();
  await page.keyboard.press("Escape");
  await form.getByRole("button", { name: "Add", exact: true }).click();
  await expect(form.getByTestId("board-name-input")).toBeDisabled();
  await expect(form.getByTestId("board-style-toggle")).toBeDisabled();
  await expect(form.getByRole("button", { name: "Add", exact: true })).toBeDisabled();
  await page.keyboard.press("Escape");
  const confirm = page.getByRole("dialog", { name: "Leave while saving?" });
  await expect(confirm).toBeVisible();
  await confirm.getByRole("button", { name: "Stay" }).click();
  await expect(form).toBeVisible();
  await form.getByRole("button", { name: "Close" }).click();
  await confirm.getByRole("button", { name: "Leave" }).click();
  await expect(form).toBeHidden();
  release();
  const status = page.getByRole("complementary", { name: "Save activity" });
  await expect(status).toContainText("Board was not saved");
  await status.getByRole("button", { name: "Recover draft for New board: Recover this board" }).click();
  await expect(form.getByTestId("board-name-input")).toHaveValue("Recover this board");
  await expect(form).toHaveAttribute("data-surface", "cork");
  await expect(form).toHaveAttribute("data-tint", "sage");
  await form.getByTestId("board-style-toggle").click();
  await expect(form.getByTestId("board-style-panel").getByRole("button", { name: "green", exact: true })).toHaveAttribute("aria-pressed", "true");
  expect(requests).toBe(1);
});

localTest("does not navigate when a board save completes after leaving", async ({ testContext: { page, admin, userId } }) => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  let sent!: () => void;
  const started = new Promise<void>((resolve) => { sent = resolve; });
  await page.route("**/api/form-saves/boards", async (route) => {
    const response = await route.fetch();
    sent();
    await gate;
    await route.fulfill({ response });
  });
  await page.getByTestId("board-add").click();
  const form = page.getByTestId("add-board");
  await form.getByTestId("board-name-input").fill("Background board");
  await form.getByRole("button", { name: "Add", exact: true }).click();
  await started;
  await form.getByRole("button", { name: "Close" }).click();
  await page.getByRole("dialog", { name: "Leave while saving?" }).getByRole("button", { name: "Leave" }).click();
  release();
  await expect(page.getByRole("complementary", { name: "Save activity" })).toContainText("Saved");
  await expect(page).toHaveURL("/");
  const { data, error } = await admin.from("boards").select("name").eq("user_id", userId).eq("name", "Background board");
  expect(error).toBeNull();
  expect(data).toHaveLength(1);
});

localTest("hides an in-flight board draft after an account event", async ({ testContext: { page } }) => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  let sent!: () => void;
  const started = new Promise<void>((resolve) => { sent = resolve; });
  await page.route("**/api/form-saves/boards", async (route) => {
    sent();
    await gate;
    await route.fulfill({ json: { error: "Old account error" } });
  });
  try {
    await page.getByTestId("board-add").click();
    const form = page.getByTestId("add-board");
    await form.getByTestId("board-name-input").fill("Private board draft");
    await form.getByRole("button", { name: "Add", exact: true }).click();
    await started;
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (!url) throw new Error("Missing local Supabase URL.");
    const storageKey = `sb-${new URL(url).hostname.split(".")[0]}-auth-token`;
    await page.evaluate((key) => {
      const channel = new BroadcastChannel(key);
      channel.postMessage({ event: "SIGNED_OUT", session: null });
      channel.close();
    }, storageKey);
    await expect(form).toBeHidden();
    await expect(page.getByRole("complementary", { name: "Save activity" })).toHaveCount(0);
    release();
    await expect(page.getByText("Old account error")).toHaveCount(0);
  } finally {
    release();
  }
});

localTest("does not retry or discard an uncertain board creation", async ({ testContext: { page } }) => {
  let requests = 0;
  await page.route("**/api/form-saves/boards", async (route) => {
    requests++;
    await route.abort("connectionreset");
  });
  await page.getByTestId("board-add").click();
  const form = page.getByTestId("add-board");
  await form.getByTestId("board-name-input").fill("Uncertain board");
  await form.getByRole("button", { name: "Add", exact: true }).click();
  await expect(form.getByRole("alert")).toContainText("Outcome unknown");
  await expect(form.getByRole("button", { name: "Add", exact: true })).toBeDisabled();
  await form.getByRole("button", { name: "Close" }).click();
  await page.getByRole("dialog", { name: "Leave while saving?" }).getByRole("button", { name: "Leave" }).click();
  const status = page.getByRole("complementary", { name: "Save activity" });
  await expect(status).toContainText("Outcome unknown");
  await expect(status.getByRole("button")).toHaveCount(0);
  expect(requests).toBe(1);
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

localTest("orders rapid board colors and continues after leaving", async ({ testContext: { page, admin, userId } }) => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  let requests = 0;
  await page.route("**/api/form-saves/boards/color", async (route) => {
    requests++;
    if (requests === 1) await gate;
    await route.continue();
  });
  await page.getByTestId("board-edit").first().click();
  const editor = page.getByTestId("manage-board");
  await editor.getByTestId("board-style-toggle").click();
  const panel = editor.getByTestId("board-style-panel");
  await panel.getByRole("button", { name: "green", exact: true }).click();
  await panel.getByRole("button", { name: "pink", exact: true }).click();
  await expect(panel.getByRole("button", { name: "pink", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(editor.getByRole("status")).toContainText("Saving");
  await expect.poll(() => requests).toBe(1);
  await page.keyboard.press("Escape");
  await editor.getByRole("button", { name: "Close" }).click();
  await page.getByRole("dialog", { name: "Leave while saving?" }).getByRole("button", { name: "Leave" }).click();
  await expect(editor).toBeHidden();
  release();
  await expect.poll(async () => {
    const { data, error } = await admin.from("board_preferences").select("default_color").eq("user_id", userId).maybeSingle();
    if (error) throw new Error(error.message);
    return data?.default_color;
  }).toBe("pink");
  expect(requests).toBe(2);
});

localTest("allows explicitly retrying a failed automatic board choice", async ({ testContext: { page, admin, userId } }) => {
  let requests = 0;
  await page.route("**/api/form-saves/boards/color", async (route) => {
    requests++;
    if (requests === 1) await route.fulfill({ status: 403, body: "Rejected" });
    else await route.continue();
  });
  await page.getByTestId("board-edit").first().click();
  const editor = page.getByTestId("manage-board");
  await editor.getByTestId("board-style-toggle").click();
  await editor.getByTestId("board-style-panel").getByRole("button", { name: "green", exact: true }).click();
  await expect(editor.getByRole("alert")).toBeVisible();
  await page.keyboard.press("Escape");
  await editor.getByRole("button", { name: "Close" }).click();
  const status = page.getByRole("complementary", { name: "Save activity" });
  await expect(status).toContainText("Not saved");
  expect(requests).toBe(1);
  await status.getByRole("button", { name: /Retry choice for/ }).click();
  await expect.poll(async () => {
    const { data, error } = await admin.from("board_preferences").select("default_color").eq("user_id", userId).maybeSingle();
    if (error) throw new Error(error.message);
    return data?.default_color;
  }).toBe("green");
  expect(requests).toBe(2);
});

localTest("keeps a later board name even when it matches the original", async ({ testContext: { page, admin, userId } }) => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  let requests = 0;
  await page.route("**/api/form-saves/boards/name", async (route) => {
    requests++;
    if (requests === 1) await gate;
    await route.continue();
  });
  await page.getByTestId("board-edit").first().click();
  const editor = page.getByTestId("manage-board");
  await editor.getByTestId("board-edit-info").click();
  const input = editor.getByTestId("board-name-input");
  const original = await input.inputValue();
  await input.fill("Temporary name");
  await input.press("Enter");
  await input.fill(original);
  await input.press("Enter");
  await expect.poll(() => requests).toBe(1);
  release();
  await expect.poll(async () => {
    const { data, error } = await admin.from("board_preferences").select("default_name").eq("user_id", userId).maybeSingle();
    if (error) throw new Error(error.message);
    return data?.default_name;
  }).toBe(original);
  expect(requests).toBe(2);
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
