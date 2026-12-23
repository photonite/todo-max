import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { localSessionCookies } from "./local-session";

// Runs against a local Supabase with throwaway users, never a hosted one. The app must be pointed at the same project.
test.skip(process.env.RUN_LOCAL_BOARD_E2E !== "1", "Requires explicitly enabled local Supabase test users.");

test.use({ actionTimeout: 20_000 });

test("a card exported by Sam is imported again from the board panel, as a new card with its parts and none of the people or comments", async ({ browser, baseURL }, testInfo) => {
  testInfo.setTimeout(240_000);
  const { admin, person, ok, run, copies, cleanup } = await setup(browser, baseURL);
  try {
    const sam = await person("Sam");
    const lena = await person("Lena");
    const made = async (title: string, extra: Record<string, unknown> = {}) => ok(await admin.from("todos").insert({ owner_id: sam.id, title, ...extra }).select("id").single()).id;
    const trip = await made(`Trip ${run}`);
    const flights = await made(`Flights ${run}`, { parent_id: trip });
    await made(`Window seat ${run}`, { parent_id: flights, kind: "note" });
    const hotel = await made(`Hotel ${run}`, { parent_id: trip });
    ok(await admin.from("todos").update({ status: "done" }).eq("id", flights));
    ok(await admin.from("todos").update({ status: "in_progress" }).eq("id", hotel));
    ok(await admin.from("todo_entries").insert({ todo_id: trip, author_id: sam.id, author_name: "Sam", body: `Bring the passports ${run}` }));
    ok(await admin.from("todo_members").insert({ todo_id: trip, user_id: lena.id }));

    const exported = await sam.page.request.get(`/api/export/card/${trip}`);
    expect(exported.status()).toBe(200);
    const file = await exported.text();
    expect(file).toContain("comments");

    await openBoardPanel(sam.page);
    await sam.page.getByTestId("manage-board").getByTestId("import-button").click();
    const panel = sam.page.locator("#import-board-default");
    await expect(panel).toBeVisible();
    await panel.getByTestId("import-file").setInputFiles({ name: "trip.json", mimeType: "application/json", buffer: Buffer.from(file) });
    // The preview comes first, and nothing is made until it is confirmed.
    await expect(panel.getByTestId("import-summary")).toBeVisible();
    await expect(panel.getByTestId("import-left-out")).toBeVisible();
    await testInfo.attach("import-preview", { body: await sam.page.screenshot(), contentType: "image/png" });
    expect(await copies(sam.id, `Trip ${run}`)).toHaveLength(1);
    await panel.getByTestId("import-confirm").click();
    await sam.page.waitForURL(/\/b\/unsorted/);

    const [original, copy] = await copies(sam.id, `Trip ${run}`).then((rows) => [rows.find((r) => r.id === trip)!, rows.find((r) => r.id !== trip)!]);
    expect(copy).toBeTruthy();
    const inside = ok(await admin.from("todos").select("id, title, kind, status, parent_id, owner_id").eq("parent_id", copy.id));
    const flightsCopy = inside.find((c) => c.title === `Flights ${run}`)!;
    expect(inside.map((c) => [c.title, c.status, c.owner_id]).sort()).toEqual([[`Flights ${run}`, "done", sam.id], [`Hotel ${run}`, "in_progress", sam.id]]);
    const seat = ok(await admin.from("todos").select("title, kind").eq("parent_id", flightsCopy.id));
    expect(seat).toEqual([{ title: `Window seat ${run}`, kind: "note" }]);
    // No comment, no person, and the card that was exported has not changed.
    expect(ok(await admin.from("todo_entries").select("id").eq("todo_id", copy.id))).toEqual([]);
    expect(ok(await admin.from("todo_members").select("user_id").eq("todo_id", copy.id))).toEqual([]);
    expect(ok(await admin.from("todo_entries").select("id").eq("todo_id", original.id))).toHaveLength(1);
    // It is Sam's own, in Unsorted: not on a board, not on Focus.
    expect(ok(await admin.from("board_cards").select("todo_id").eq("todo_id", copy.id))).toEqual([]);
    expect(ok(await admin.from("todo_focus").select("todo_id").eq("todo_id", copy.id))).toEqual([]);
    await expect(sam.page.getByText(`Trip ${run}`).first()).toBeVisible();
  } finally {
    await cleanup();
  }
});

test("a board file imported twice makes two boards, the second with a number", async ({ browser, baseURL }) => {
  const { admin, person, ok, run, cleanup } = await setup(browser, baseURL);
  try {
    const sam = await person("Sam");
    const board = ok(await admin.from("boards").insert({ user_id: sam.id, name: `Home ${run}`, color: "blue", position: 1 }).select("id").single()).id;
    const card = ok(await admin.from("todos").insert({ owner_id: sam.id, title: `Paint ${run}` }).select("id").single()).id;
    ok(await admin.from("board_cards").insert({ board_id: board, todo_id: card }));

    const file = await (await sam.page.request.get(`/api/export/board/${board}`)).text();
    const send = (data: string, query = "") => sam.page.request.post(`/api/import${query}`, { data: Buffer.from(data), headers: { "Content-Type": "application/json" } });
    const preview = await send(file, "?preview=1");
    expect(preview.status()).toBe(200);
    expect(await preview.json()).toMatchObject({ summary: { cards: 1, boards: 1 } });
    const names = async () => ok(await admin.from("boards").select("name").eq("user_id", sam.id)).map((b) => b.name).sort();
    expect(await names()).toEqual([`Home ${run}`]);

    for (const n of [1, 2]) {
      const response = await send(file);
      expect(response.status()).toBe(200);
      expect((await response.json()).where).toMatch(/^\/b\/[0-9a-f-]{36}$/);
      expect(await names()).toHaveLength(n + 1);
    }
    expect(await names()).toEqual([`Home ${run}`, `Home ${run} (2)`, `Home ${run} (3)`].sort());
    // Each new board holds its own copy of the card.
    const titles = ok(await admin.from("todos").select("id").eq("owner_id", sam.id).eq("title", `Paint ${run}`));
    expect(titles).toHaveLength(3);
  } finally {
    await cleanup();
  }
});

test("a bad file creates nothing, and someone signed out is refused", async ({ browser, baseURL }) => {
  const { admin, person, ok, run, cleanup } = await setup(browser, baseURL);
  try {
    const sam = await person("Sam");
    const count = async () => ok(await admin.from("todos").select("id").eq("owner_id", sam.id)).length;
    const good = { id: "a", kind: "todo", title: `Fine ${run}`, description: null, status: "open", createdAt: "2026-01-01T00:00:00Z", cards: [] };
    const bad = { ...good, id: "b", title: `Bad ${run}`, attachments: [{ name: "x", url: "javascript:alert(1)" }] };
    const file = (cards: unknown[], over: Record<string, unknown> = {}) => JSON.stringify({ version: 1, exportedAt: "2026-02-01T00:00:00Z", scope: "board", board: { name: `Board ${run}`, color: "blue", sort: "newest", surface: "dots", tint: "natural" }, cards, ...over });
    const send = (data: string) => sam.page.request.post("/api/import", { data: Buffer.from(data), headers: { "Content-Type": "application/json" } });

    // The second card is the one at fault: the first is not made either, and neither is the board.
    for (const [body, key] of [[file([good, bad]), "invalid"], ["not json", "notJson"], [file([good], { version: 2 }), "newerVersion"], [JSON.stringify({ hello: 1 }), "notExport"]] as const) {
      const response = await send(body);
      expect(response.status()).toBe(400);
      expect(await response.json()).toMatchObject({ key });
    }
    expect(await count()).toBe(0);
    expect(ok(await admin.from("boards").select("id").eq("user_id", sam.id))).toEqual([]);

    const stranger = await browser.newContext();
    const refused = await stranger.request.post(`${baseURL}/api/import`, { data: Buffer.from(file([good])), headers: { "Content-Type": "application/json" } });
    expect(refused.status()).toBe(401);
    await stranger.close();
    expect(await count()).toBe(0);
  } finally {
    await cleanup();
  }
});

/** The default board's panel, opened the way the app's own pencil does. */
async function openBoardPanel(page: Page) {
  await page.goto("/");
  await expect(async () => {
    await page.evaluate(() => window.dispatchEvent(new CustomEvent("boards:edit", { detail: null })));
    await expect(page.getByTestId("manage-board")).toBeVisible({ timeout: 1500 });
  }).toPass({ timeout: 30_000 });
}

async function setup(browser: import("@playwright/test").Browser, baseURL: string | undefined) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !publicKey || !secret || !["127.0.0.1", "localhost"].includes(new URL(url).hostname)) throw new Error("A local Supabase URL and keys are required.");
  if (!baseURL) throw new Error("Playwright's baseURL is required.");
  const admin = createClient(url, secret, { auth: { autoRefreshToken: false, persistSession: false } });
  const ids: string[] = [];
  const contexts: BrowserContext[] = [];
  const run = randomUUID().slice(0, 8);
  async function person(name: string): Promise<{ id: string; page: Page }> {
    const email = `import-${run}-${name.toLowerCase()}@example.test`;
    const created = await admin.auth.admin.createUser({ email, email_confirm: true, user_metadata: { full_name: name } });
    if (created.error || !created.data.user) throw new Error("Could not create a local test user.");
    ids.push(created.data.user.id);
    const cookies = await localSessionCookies(url!, publicKey!, created.data.user.id, email);
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    contexts.push(context);
    await context.addCookies(cookies.map(({ name: n, value }) => ({ name: n, value, url: baseURL! })));
    return { id: created.data.user.id, page: await context.newPage() };
  }
  const ok = <T,>(result: { data: T; error: { message: string } | null }): NonNullable<T> => {
    if (result.error) throw new Error(result.error.message);
    return result.data as NonNullable<T>;
  };
  const cleanup = async () => {
    for (const context of contexts) await context.close();
    for (const id of ids) await admin.auth.admin.deleteUser(id);
  };
  const copies = async (owner: string, title: string) => ok(await admin.from("todos").select("id").eq("owner_id", owner).eq("title", title));
  return { admin, person, ok, run, copies, cleanup };
}
