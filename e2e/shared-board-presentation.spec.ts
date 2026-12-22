import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { localSessionCookies } from "./local-session";

// Runs against a local Supabase with throwaway users, never a hosted one. The app must be pointed at the same project.
test.skip(process.env.RUN_LOCAL_BOARD_E2E !== "1", "Requires explicitly enabled local Supabase test users.");

test.use({ actionTimeout: 20_000 });

/** Opens a board's Sharing tab. The page may not be listening yet, so the request is repeated until it is. */
async function openSharing(page: Page, board: string) {
  await expect(async () => {
    await page.evaluate((id) => window.dispatchEvent(new CustomEvent("boards:edit", { detail: id })), board);
    await expect(page.getByTestId("board-tab-sharing")).toBeVisible({ timeout: 1500 });
  }).toPass({ timeout: 30_000 });
  await page.getByTestId("board-tab-sharing").click();
}

test("shared boards: options, new notes, pins, and the same cards for everyone", async ({ browser, baseURL }, testInfo) => {
  testInfo.setTimeout(420_000);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !publicKey || !secret || !["127.0.0.1", "localhost"].includes(new URL(url).hostname) || new URL(url).port !== "54321") {
    throw new Error("Local Supabase URL and keys are required.");
  }
  if (!baseURL) throw new Error("Playwright's baseURL is required.");
  const admin = createClient(url, secret, { auth: { autoRefreshToken: false, persistSession: false } });
  const ids: string[] = [];
  const contexts: BrowserContext[] = [];
  const run = randomUUID().slice(0, 8);

  async function person(name: string, instance: Browser): Promise<{ id: string; page: Page }> {
    const email = `shared-${run}-${name.toLowerCase()}@example.test`;
    const created = await admin.auth.admin.createUser({ email, email_confirm: true, user_metadata: { full_name: name } });
    if (created.error || !created.data.user) throw new Error("Could not create a local test user.");
    ids.push(created.data.user.id);
    const cookies = await localSessionCookies(url!, publicKey!, created.data.user.id, email);
    const context = await instance.newContext();
    contexts.push(context);
    await context.addCookies(cookies.map(({ name: n, value }) => ({ name: n, value, url: baseURL! })));
    return { id: created.data.user.id, page: await context.newPage() };
  }
  const ok = <T,>(result: { data: T; error: { message: string } | null }): NonNullable<T> => {
    if (result.error) throw new Error(result.error.message);
    return result.data as NonNullable<T>;
  };

  try {
    const lena = await person("Lena", browser);
    const sam = await person("Sam", browser);
    const ana = await person("Ana", browser);
    const board = ok(await admin.from("boards").insert({ user_id: lena.id, name: `Team ${run}`, color: "blue", position: 1, is_shared: true }).select("id").single()).id;
    ok(await admin.from("board_members").insert([{ board_id: board, user_id: sam.id, role: "member" }, { board_id: board, user_id: ana.id, role: "admin" }]));
    const made = ok(await admin.from("todos").insert([
      { owner_id: lena.id, title: `Lena note ${run}`, description: "one" },
      { owner_id: sam.id, title: `Sam note ${run}` },
    ]).select("id, title"));
    ok(await admin.from("board_cards").insert(made.map((todo) => ({ board_id: board, todo_id: todo.id }))));

    // The owner keeps order and looks together; a member has no such switches.
    await lena.page.goto(`/b/${board}`);
    await openSharing(lena.page, board);
    await lena.page.getByTestId("board-together-order").check({ force: true });
    await expect(lena.page.getByTestId("board-together-order")).toBeChecked();
    await expect(lena.page.getByTestId("board-together-styling")).toBeEnabled();
    await lena.page.getByTestId("board-together-styling").check({ force: true });
    await expect.poll(async () => ok(await admin.from("boards").select("share_order, share_styling").eq("id", board).single())).toEqual({ share_order: true, share_styling: true });

    // A member's new note on the board keeps its frame and size for everyone.
    await sam.page.goto(`/b/${board}`);
    await expect(async () => {
      if (await sam.page.getByTestId("note-preview").isVisible()) return;
      await sam.page.getByRole("button", { name: "New card" }).click();
      await expect(sam.page.getByTestId("note-preview")).toBeVisible({ timeout: 1500 });
    }).toPass({ timeout: 30_000 });
    const title = `Framed ${run}`;
    await sam.page.getByPlaceholder("What needs doing?").fill(title);
    await sam.page.getByTestId("look-toggle").click();
    await sam.page.getByRole("button", { name: "large" }).first().click();
    await sam.page.getByRole("button", { name: /stars/i }).first().click();
    await sam.page.keyboard.press("Escape");
    await sam.page.getByRole("button", { name: "Stick it" }).click();
    let framed = "";
    await expect.poll(async () => {
      const todo = (await admin.from("todos").select("id").eq("title", title).maybeSingle()).data;
      if (!todo) return null;
      framed = todo.id;
      const card = (await admin.from("board_cards").select("shared_frame, shared_size").eq("board_id", board).eq("todo_id", todo.id).maybeSingle()).data;
      return card && { frame: card.shared_frame, size: card.shared_size };
    }).toEqual({ frame: "stars", size: "large" });

    // Pinning it is the board's pin, and it is in the note's activity once.
    await sam.page.goto(`/t/${framed}?board=${board}`);
    await sam.page.getByRole("button", { name: "Pin", exact: true }).first().click();
    await expect.poll(async () => (await admin.from("board_cards").select("shared_pinned").eq("todo_id", framed).single()).data?.shared_pinned).toBe(true);
    expect((await admin.from("todo_activity").select("id").eq("todo_id", framed).eq("kind", "pinned")).data).toHaveLength(1);
    expect((await admin.from("todo_pins").select("todo_id").eq("todo_id", framed)).data).toHaveLength(0);

    // Everyone sees the same cards, in the same order, at the same sizes.
    const layout = async (page: Page) => {
      await page.goto(`/b/${board}`);
      await expect(page.getByTestId("note-link").first()).toBeVisible();
      return page.evaluate(() => [...document.querySelectorAll('[data-testid="note-link"]')].map((link) => {
        const item = link.closest("li")!;
        return `${link.textContent?.slice(0, 12)}:${(item as HTMLElement).offsetHeight}`;
      }));
    };
    const seen = [await layout(lena.page), await layout(sam.page), await layout(ana.page)];
    expect(seen[1]).toEqual(seen[0]);
    expect(seen[2]).toEqual(seen[0]);
    expect(seen[0][0]).toContain("Framed");

    // A member can leave from the line with Done, and has no switches for the options.
    await openSharing(sam.page, board);
    await expect(sam.page.getByTestId("board-together")).toHaveCount(0);
    const leave = await sam.page.getByRole("button", { name: "Leave board" }).boundingBox();
    const done = await sam.page.getByRole("button", { name: "Done" }).boundingBox();
    expect(Math.abs(leave!.y - done!.y)).toBeLessThan(20);

    // A member resizes it for everyone from the note.
    await sam.page.goto(`/t/${framed}?board=${board}`);
    await sam.page.getByRole("button", { name: "Style", exact: true }).click();
    await sam.page.getByRole("button", { name: "small", exact: true }).click();
    await expect.poll(async () => (await admin.from("board_cards").select("shared_size").eq("todo_id", framed).single()).data?.shared_size).toBe("small");

    // The owner adds a note of their own to the board, with the warning, and takes it off again.
    const own = ok(await admin.from("todos").insert({ owner_id: lena.id, title: `Personal ${run}` }).select("id").single()).id;
    ok(await admin.from("todo_focus").insert({ user_id: lena.id, todo_id: own }));
    const onBoard = async () => (await admin.from("board_cards").select("todo_id").eq("board_id", board).eq("todo_id", own)).data?.length;
    await lena.page.goto(`/t/${own}`);
    for (const [action, expected] of [["add", 1], ["remove", 0]] as const) {
      await expect(async () => {
        if (await lena.page.getByRole("dialog").isVisible()) return;
        const choice = lena.page.getByTestId("shared-board-choice").filter({ hasText: `Team ${run}` });
        if (!await choice.isVisible()) await lena.page.getByTestId("board-button").click({ timeout: 1500 });
        await choice.click({ timeout: 1500 });
        await expect(lena.page.getByRole("dialog")).toBeVisible({ timeout: 1500 });
      }).toPass({ timeout: 30_000 });
      await expect(lena.page.getByRole("dialog")).toContainText(action === "add" ? "Everyone on" : "Remove");
      await lena.page.getByRole("button", { name: "Confirm" }).click();
      await expect.poll(onBoard).toBe(expected);
    }

    // Turning the options off gives everyone their own order and looks back.
    await openSharing(lena.page, board);
    await expect(lena.page.getByTestId("board-together-styling")).toBeEnabled();
    await lena.page.getByTestId("board-together-styling").uncheck({ force: true });
    await expect.poll(async () => (await admin.from("board_cards").select("shared_frame").eq("todo_id", framed).single()).data?.shared_frame).toBeNull();
  } finally {
    await Promise.all(contexts.map((context) => context.close()));
    for (const id of ids) await admin.from("boards").delete().eq("user_id", id);
    for (const id of ids) await admin.auth.admin.deleteUser(id);
  }
});
