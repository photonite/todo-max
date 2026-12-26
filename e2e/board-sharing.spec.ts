import { execFileSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { expect, test, type Browser, type BrowserContext } from "@playwright/test";
import { localSessionCookies, appBase } from "./local-session";

test.skip(process.env.RUN_LOCAL_BOARD_E2E !== "1", "Requires explicitly enabled local Supabase test users.");

test("shares an existing board, joins by link, and manages members", async ({ browser }, testInfo) => {
  testInfo.setTimeout(90_000);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !publicKey || !secret || !["127.0.0.1", "localhost"].includes(new URL(url).hostname) || new URL(url).port !== "54321") {
    throw new Error("Local Supabase URL and keys are required.");
  }
  const admin = createClient(url, secret, { auth: { autoRefreshToken: false, persistSession: false } });
  const ids: string[] = [];
  const emails: string[] = [];
  const contexts: BrowserContext[] = [];

  async function signedIn(name: string, browserInstance: Browser) {
    const email = `board-test-${randomUUID()}@example.test`;
    const created = await admin.auth.admin.createUser({ email, email_confirm: true, user_metadata: { full_name: name } });
    if (created.error || !created.data.user) throw new Error("Could not create a local test user.");
    ids.push(created.data.user.id);
    emails.push(email);
    const cookies = await localSessionCookies(url!, publicKey!, created.data.user.id, email);
    const context = await browserInstance.newContext();
    contexts.push(context);
    await context.addCookies(cookies.map((cookie) => ({ ...cookie, url: appBase })));
    return context.newPage();
  }

  try {
    const owner = await signedIn("Board Owner", browser);
    const member = await signedIn("Board Member", browser);
    const visitor = await signedIn("Another Member", browser);
    const errors: string[] = [];
    owner.on("pageerror", (error) => errors.push(error.stack ?? error.message));
    member.on("pageerror", (error) => errors.push(error.stack ?? error.message));

    await owner.goto("/");
    await expect(owner.locator('div[hidden][id^="S:"]')).toHaveCount(0);
    await owner.locator("main").getByTestId("board-title").click();
    await owner.getByTestId("board-add").click();
    const addBoard = owner.getByTestId("add-board");
    await addBoard.getByRole("textbox", { name: "New board" }).fill("Team");
    await addBoard.getByRole("button", { name: "Add", exact: true }).click();
    const titleButton = owner.locator("main").getByTestId("board-title").filter({ hasText: "Team" });
    await expect(titleButton).toBeVisible();
    const settings = owner.locator("main .board-title-wrap").filter({ has: owner.getByTestId("board-title").filter({ hasText: "Team" }) }).getByTestId("board-title-edit");
    const boardUrl = owner.url();
    await expect(owner.getByTestId("board-people")).toHaveCount(0);

    await owner.setViewportSize({ width: 375, height: 812 });
    await owner.getByRole("button", { name: "New card" }).click();
    const form = owner.getByTestId("note-preview");
    const title = form.getByRole("textbox", { name: "Title" });
    await title.fill("Existing shared card XX");
    await title.evaluate((input: HTMLInputElement) => {
      input.focus();
      input.setSelectionRange(input.value.length - 2, input.value.length);
    });
    const opener = form.getByRole("button", { name: "Add an emoji" }).first();
    await opener.focus();
    await owner.keyboard.press("Enter");
    const picker = owner.getByRole("group", { name: "Emoji", exact: true });
    await expect(picker).toBeVisible();
    const bounds = await picker.boundingBox();
    expect(bounds).not.toBeNull();
    expect(bounds!.x).toBeGreaterThanOrEqual(0);
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(375);
    for (const group of ["Responses", "Feelings", "Everyday", "Notes and tasks", "Vacation and travel", "Camping and outdoors", "Study", "Work", "Party"]) {
      await expect(picker.getByRole("group", { name: group })).toHaveCount(1);
    }
    await owner.keyboard.press("Escape");
    await expect(picker).toBeHidden();
    await expect(title).toBeFocused();
    await opener.focus();
    await owner.keyboard.press("Enter");
    const plane = picker.getByRole("group", { name: "Everyday" }).getByRole("button", { name: "✈️" });
    await plane.focus();
    await owner.keyboard.press("Enter");
    await expect(title).toHaveValue("Existing shared card ✈️");
    await expect(title).toBeFocused();
    expect(await title.evaluate((input: HTMLInputElement) => [input.selectionStart, input.selectionEnd])).toEqual([23, 23]);
    await form.getByRole("textbox", { name: "Description" }).fill("Relax 🏠");
    await owner.getByRole("button", { name: "Stick it", exact: true }).click();
    const card = owner.getByTestId("todo").filter({ hasText: "Existing shared card" });
    await expect(card).toBeVisible();
    const displayedTitle = card.getByTestId("note-title");
    await expect(displayedTitle.getByTestId("ink")).toHaveCount(1);
    expect(await displayedTitle.evaluate((element) => {
      const selection = window.getSelection()!;
      selection.selectAllChildren(element);
      return selection.toString();
    })).toBe("Existing shared card ✈️");
    await card.getByTestId("note-link").click();
    await expect(owner.getByTestId("detail")).toContainText("Existing shared card");
    // The screen can be put back once as it settles, which closes a field opened too early.
    await expect(async () => {
      await owner.getByTestId("detail").getByRole("heading", { level: 2 }).click();
      await expect(owner.getByRole("textbox", { name: "Title" })).toBeVisible({ timeout: 1000 });
    }).toPass();
    await expect(owner.getByRole("textbox", { name: "Title" })).toHaveValue("Existing shared card ✈️");
    await owner.getByRole("textbox", { name: "Title" }).press("Escape");
    await owner.getByTestId("description").click();
    await expect(owner.getByRole("textbox", { name: "Description" })).toHaveValue("Relax 🏠");
    await owner.getByRole("textbox", { name: "Description" }).press("Escape");
    await expect(owner.getByTestId("description")).toHaveText("Relax 🏠");
    await expect(owner.getByTestId("description").getByTestId("ink")).toHaveCount(1);
    await owner.getByRole("textbox", { name: "Write a comment" }).fill("Plan later");
    await owner.getByRole("button", { name: "Send", exact: true }).click();
    const comment = owner.getByTestId("comment");
    await expect(comment).toHaveText(/Plan later/);
    await comment.getByRole("button", { name: "Edit comment" }).click();
    const draft = comment.getByRole("textbox", { name: "Edit your comment" });
    await draft.evaluate((input: HTMLTextAreaElement) => {
      input.focus();
      input.setSelectionRange(5, 10);
    });
    await comment.getByRole("button", { name: "Add an emoji" }).click();
    await owner.getByRole("group", { name: "Emoji", exact: true }).getByRole("group", { name: "Everyday" }).getByRole("button", { name: "🍕" }).click();
    await expect(draft).toHaveValue("Plan 🍕");
    await expect(draft).toBeFocused();
    await comment.getByRole("button", { name: "Save", exact: true }).click();
    await expect(owner.getByTestId("comment-body")).toHaveText("Plan 🍕");
    await expect(owner.getByTestId("comment-body").getByTestId("ink")).toHaveCount(1);
    await owner.keyboard.press("Escape");
    await owner.setViewportSize({ width: 1280, height: 720 });
    await owner.goto(boardUrl);

    // Right after a navigation the page may not be hydrated yet, and a click then does nothing: retry until the dialog opens.
    await expect(async () => {
      await settings.click({ timeout: 2000 });
      await expect(owner.getByTestId("manage-board")).toBeVisible({ timeout: 2000 });
    }).toPass({ timeout: 20_000 });
    await expect(owner.getByTestId("manage-board").getByTestId("board-sharing")).toHaveCount(0);
    await owner.getByTestId("manage-board").getByRole("button", { name: "Done" }).click();
    await settings.click();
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
    await owner.keyboard.press("Escape");
    await ownerPeople.getByTestId("board-add-people").click();

    const emailToken = randomUUID();
    const boardId = new URL(boardUrl).pathname.split("/").at(-1)!;
    const tokenHash = createHash("sha256").update(emailToken).digest("hex");
    execFileSync("docker", ["exec", "supabase_db_todo-max", "psql", "-U", "postgres", "-d", "postgres", "-v", "ON_ERROR_STOP=1", "-c",
      `insert into public.board_invites (board_id, invited_email, token_hash) values ('${boardId}', '${emails[1]}', '${tokenHash}')`]);
    const emailLink = `/board-invite/${emailToken}`;
    await member.goto(emailLink);
    await member.getByRole("button", { name: "Decline" }).click();
    await member.waitForURL("/");
    await member.goto(emailLink);
    await expect(member.getByText("This invitation is no longer available.")).toBeVisible();

    await member.goto(link);
    await member.getByRole("button", { name: "Decline" }).click();
    await member.waitForURL("/");
    await member.goto(link);
    await expect(member.getByRole("button", { name: "Join board" })).toBeVisible();
    await visitor.goto(link);
    await visitor.getByRole("button", { name: "Join board" }).click();
    await expect(visitor.getByTestId("todo").filter({ hasText: "Existing shared card" })).toBeVisible();
    await member.getByRole("button", { name: "Join board" }).click();
    await expect(member.getByTestId("todo").filter({ hasText: "Existing shared card" })).toBeVisible();
    const memberPeople = member.getByTestId("board-people");
    await expect(memberPeople.locator('[data-tooltip="Board Owner (Owner)"]')).toBeVisible();
    await expect(memberPeople.locator('[data-tooltip="Board Member"]')).toHaveCount(0);
    await expect(memberPeople.getByTestId("board-owner").getByTestId("avatar-initials")).toBeVisible();
    await expect(memberPeople.getByRole("button", { name: "You", exact: true }).getByTestId("avatar-initials")).toBeVisible();
    await expect(ownerPeople.locator('[data-tooltip="Board Member"]')).toBeVisible();
    // On a phone the tags make way for the notes: the people are a row of the header's "more" menu, and the name says it is shared.
    await member.setViewportSize({ width: 390, height: 844 });
    await expect(member.locator('[data-testid="board-people"]:visible')).toHaveCount(0);
    await expect(member.getByTestId("board-title-shared")).toBeVisible();
    await member.locator("[data-board-bar]").getByTestId("more").click();
    const peopleRow = member.getByTestId("more-menu").getByTestId("more-people");
    await expect(peopleRow).toHaveAccessibleName("People, 3");
    await peopleRow.click();
    await expect(member.getByTestId("more-menu")).toBeHidden();
    await expect(member.getByTestId("board-sharing")).toBeVisible();
    await member.keyboard.press("Escape");
    await member.setViewportSize({ width: 1280, height: 720 });
    await expect(memberPeople.locator('[data-tooltip="Board Owner (Owner)"]')).toBeVisible();
    await expect(member.getByTestId("board-title-shared")).toBeHidden();
    await member.setViewportSize({ width: 390, height: 844 });
    await expect(sharing.getByTestId("board-member").filter({ hasText: "Board Member" })).toBeVisible();
    await sharing.getByTestId("board-member").filter({ hasText: "Board Member" }).getByRole("button", { name: "Make admin" }).click();
    await expect(sharing.getByTestId("board-member").filter({ hasText: "Board Member" })).toContainText("Admin");
    await owner.getByRole("dialog", { name: "Board", exact: true }).getByRole("button", { name: "Done" }).click();

    const todoId = new URL((await card.getByTestId("note-link").getAttribute("href"))!, boardUrl).pathname.split("/").at(-1)!;
    const todoInvite = randomUUID();
    execFileSync("docker", ["exec", "supabase_db_todo-max", "psql", "-U", "postgres", "-d", "postgres", "-v", "ON_ERROR_STOP=1", "-c",
      `select set_config('request.jwt.claims', '{"sub":"${ids[0]}","role":"authenticated"}', false);
       insert into public.todo_invites (id, todo_id, invited_email, token_hash)
       values ('${todoInvite}', '${todoId}', '${emails[1]}', '${createHash("sha256").update(randomUUID()).digest("hex")}')`]);
    await member.reload();
    await member.locator("[data-board-bar]").getByTestId("more").click();
    await member.getByTestId("more-notifications").click();
    const notification = member.getByTestId("notification").filter({ hasText: "Existing shared card" });
    await expect(notification.getByTestId("notification-decline")).toBeVisible();
    await notification.getByTestId("notification-decline").click();
    await expect(notification.getByText("Decline this invitation? You won't be able to accept it later.")).toBeVisible();
    await notification.getByRole("button", { name: "Cancel" }).click();
    await expect(notification.getByTestId("notification-join")).toBeVisible();
    await notification.getByTestId("notification-decline").click();
    await member.route("**/api/form-saves/invitations/todo/*/decline", (route) =>
      route.fulfill({ status: 403, body: "Rejected" }));
    await notification.getByRole("button", { name: "Yes, decline" }).click();
    await expect(member.locator("#notifications-menu").getByRole("alert")).toContainText("Something went wrong. Please try again.");
    await member.unrouteAll();
    await notification.getByRole("button", { name: "Yes, decline" }).click();
    await expect(notification).toHaveCount(0);
    expect(errors).toEqual([]);
  } finally {
    testInfo.setTimeout(testInfo.timeout + 30_000);
    try {
      for (const id of ids) {
        const { error } = await admin.auth.admin.deleteUser(id);
        if (error) throw new Error(`Could not remove a local test user: ${error.message}`);
      }
    } finally {
      for (const context of contexts) await context.close();
    }
  }
});
