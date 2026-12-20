import { randomUUID } from "node:crypto";
import { readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";
import { localAccessToken } from "./local-session";

test.skip(process.env.RUN_LOCAL_BOARD_E2E !== "1", "Requires explicitly enabled local Supabase test users.");

test("every tracked save route rejects unauthenticated and cross-origin requests", async ({ request }) => {
  const root = join(process.cwd(), "src/app/api/form-saves");
  function routes(directory: string): string[] {
    return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) return routes(path);
      if (entry.name !== "route.ts") return [];
      const segment = relative(root, directory).split(sep).join("/").replace(/\[id\]/g, "11111111-1111-4111-8111-111111111111");
      return [`/api/form-saves${segment ? `/${segment}` : ""}`];
    });
  }
  const paths = routes(root);
  expect(paths.length).toBeGreaterThan(0);
  for (const path of paths) {
    const unauthenticated = await request.post(path, {
      headers: { origin: "http://localhost:3100", "x-form-locale": "en", cookie: "sb-127-auth-token=invalid" },
      multipart: { confirm: "yes" },
    });
    expect(unauthenticated.status(), `${path}: missing bearer token`).toBe(401);
    expect(unauthenticated.headers()["set-cookie"], `${path}: missing bearer token`).toBeUndefined();
    const crossOrigin = await request.post(path, {
      headers: { origin: "https://other.example", "x-form-locale": "en", authorization: "Bearer invalid" },
      multipart: { confirm: "yes" },
    });
    expect(crossOrigin.status(), `${path}: cross-origin request`).toBe(403);
    expect(crossOrigin.headers()["set-cookie"], `${path}: cross-origin request`).toBeUndefined();
  }
});

test("tracked saves verify bearer tokens and never refresh cookies", async ({ request }) => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !publicKey || !secret || !["127.0.0.1", "localhost"].includes(new URL(url).hostname) || new URL(url).port !== "54321") {
    throw new Error("Local Supabase URL and keys are required.");
  }
  const admin = createClient(url, secret, { auth: { autoRefreshToken: false, persistSession: false } });
  const ids: string[] = [];
  try {
    const email = `save-${randomUUID()}@example.test`;
    const otherEmail = `owner-${randomUUID()}@example.test`;
    for (const address of [email, otherEmail]) {
      const { data, error } = await admin.auth.admin.createUser({ email: address, email_confirm: true });
      if (error || !data.user) throw error ?? new Error("Could not create a local test user.");
      ids.push(data.user.id);
    }
    const { data: link, error: linkError } = await admin.auth.admin.generateLink({ type: "magiclink", email });
    if (linkError) throw linkError;
    const auth = createClient(url, publicKey, { auth: { autoRefreshToken: false, persistSession: false } });
    const { data, error } = await auth.auth.verifyOtp({ token_hash: link.properties.hashed_token, type: "magiclink" });
    if (error || !data.session) throw error ?? new Error("Could not create a local test session.");

    const headers = {
      origin: "http://localhost:3100",
      authorization: `Bearer ${data.session.access_token}`,
      "x-form-locale": "en",
      cookie: "sb-127-auth-token=invalid",
    };
    const locale = await request.post("/api/form-saves/account/locale", {
      headers, multipart: { locale: "es" },
    });
    expect(await locale.json()).toEqual({});
    expect(locale.headers()["set-cookie"]).toBeUndefined();
    const settings = await admin.from("user_settings").select("locale").eq("user_id", ids[0]).single();
    if (settings.error) throw settings.error;
    expect(settings.data.locale).toBe("es");
    const contact = await admin.from("invite_contacts").insert({
      owner_id: ids[0], canonical: "test@example.test", email: "test@example.test", last_invited_at: new Date().toISOString(),
    });
    if (contact.error) throw contact.error;
    const removedSuggestion = await request.post("/api/form-saves/account/suggestion/remove", {
      headers, multipart: { canonical: "test@example.test" },
    });
    expect(await removedSuggestion.json()).toEqual({});
    expect(removedSuggestion.headers()["set-cookie"]).toBeUndefined();
    const contacts = await admin.from("invite_contacts").select("canonical").eq("owner_id", ids[0]);
    if (contacts.error) throw contacts.error;
    expect(contacts.data).toHaveLength(0);

    const sort = await request.post("/api/form-saves/boards/sort", {
      headers, multipart: { sort: "title", board: "", guest: "false" },
    });
    expect(await sort.json()).toEqual({});
    expect(sort.headers()["set-cookie"]).toBeUndefined();
    const pins = await request.post("/api/form-saves/boards/drop-pins", {
      headers, multipart: { mode: "pin" },
    });
    expect(await pins.json()).toEqual({});
    expect(pins.headers()["set-cookie"]).toBeUndefined();
    const preferences = await admin.from("board_preferences").select("sort, drop_pins").eq("user_id", ids[0]).single();
    if (preferences.error) throw preferences.error;
    expect(preferences.data).toMatchObject({ sort: "title", drop_pins: "pin" });
    const invalidSort = await request.post("/api/form-saves/boards/sort", {
      headers, multipart: { sort: "invalid", board: "", guest: "false" },
    });
    expect(invalidSort.status()).toBe(400);
    expect(invalidSort.headers()["set-cookie"]).toBeUndefined();

    const title = `Tracked save ${randomUUID()}`;
    const saved = await request.post("/api/form-saves/todos", { headers, multipart: { title } });
    expect(saved.status()).toBe(200);
    expect((await saved.json()).saved).toBeTruthy();
    expect(saved.headers()["set-cookie"]).toBeUndefined();
    const row = await admin.from("todos").select("id, description_version").eq("owner_id", ids[0]).eq("title", title);
    if (row.error) throw row.error;
    expect(row.data).toHaveLength(1);
    const todo = row.data[0];
    const edited = await request.post(`/api/form-saves/todos/${todo.id}/edit`, {
      headers, multipart: { title: `${title} edited`, description: "", baseDescription: "", baseVersion: String(todo.description_version) },
    });
    expect((await edited.json()).saved).toBeTruthy();
    expect(edited.headers()["set-cookie"]).toBeUndefined();
    const described = await request.post(`/api/form-saves/todos/${todo.id}/description`, {
      headers, multipart: { description: "Description", baseVersion: String(todo.description_version) },
    });
    expect((await described.json()).saved).toBeTruthy();
    expect(described.headers()["set-cookie"]).toBeUndefined();
    const invalidId = await request.post("/api/form-saves/todos/not-an-id/edit", { headers, multipart: { title } });
    expect(invalidId.status()).toBe(400);

    for (const [setting, value] of [["look", "pink"], ["frame", "marker"], ["size", "large"]]) {
      const styled = await request.post(`/api/form-saves/todos/${todo.id}/${setting}`, {
        headers, multipart: setting === "look" ? { setting: "color", value } : { board: "", value },
      });
      expect(await styled.json()).toEqual({});
      expect(styled.headers()["set-cookie"]).toBeUndefined();
    }
    const styledTodo = await admin.from("todos").select("color").eq("id", todo.id).single();
    if (styledTodo.error) throw styledTodo.error;
    expect(styledTodo.data.color).toBe("pink");
    const frame = await admin.from("todo_frames").select("frame").eq("todo_id", todo.id).eq("user_id", ids[0]).single();
    if (frame.error) throw frame.error;
    expect(frame.data.frame).toBe("marker");
    const size = await admin.from("todo_sizes").select("size").eq("todo_id", todo.id).eq("user_id", ids[0]).single();
    if (size.error) throw size.error;
    expect(size.data.size).toBe("large");

    const subtask = await request.post(`/api/form-saves/todos/${todo.id}/subtasks`, {
      headers, multipart: { title: "Child", kind: "todo" },
    });
    expect(await subtask.json()).toEqual({});
    expect(subtask.headers()["set-cookie"]).toBeUndefined();
    const children = await admin.from("todos").select("id").eq("parent_id", todo.id).eq("title", "Child");
    if (children.error) throw children.error;
    expect(children.data).toHaveLength(1);
    const completedChild = await request.post(`/api/form-saves/todos/${children.data[0].id}/status`, {
      headers, multipart: { status: "done" },
    });
    expect(await completedChild.json()).toEqual({});
    expect(completedChild.headers()["set-cookie"]).toBeUndefined();
    const completedRow = await admin.from("todos").select("status").eq("id", children.data[0].id).single();
    if (completedRow.error) throw completedRow.error;
    expect(completedRow.data.status).toBe("done");
    const undone = await request.post(`/api/form-saves/todos/${children.data[0].id}/undo-complete`, {
      headers, multipart: { confirm: "yes" },
    });
    expect(await undone.json()).toEqual({ undone: true });
    expect(undone.headers()["set-cookie"]).toBeUndefined();
    const undoneAgain = await request.post(`/api/form-saves/todos/${children.data[0].id}/undo-complete`, {
      headers, multipart: { confirm: "yes" },
    });
    expect(await undoneAgain.json()).toEqual({ undone: false });
    const invalidStatus = await request.post(`/api/form-saves/todos/${children.data[0].id}/status`, {
      headers, multipart: { status: "invalid" },
    });
    expect(invalidStatus.status()).toBe(400);
    expect(invalidStatus.headers()["set-cookie"]).toBeUndefined();
    const changedKind = await request.post(`/api/form-saves/todos/${children.data[0].id}/kind`, {
      headers, multipart: { kind: "note" },
    });
    expect(await changedKind.json()).toEqual({});
    expect(changedKind.headers()["set-cookie"]).toBeUndefined();
    const child = await admin.from("todos").select("kind").eq("id", children.data[0].id).single();
    if (child.error) throw child.error;
    expect(child.data.kind).toBe("note");
    const invalidKind = await request.post(`/api/form-saves/todos/${children.data[0].id}/kind`, {
      headers, multipart: { kind: "invalid" },
    });
    expect(invalidKind.status()).toBe(400);
    expect(invalidKind.headers()["set-cookie"]).toBeUndefined();

    const comment = await request.post(`/api/form-saves/todos/${todo.id}/comments`, {
      headers, multipart: { body: "First comment" },
    });
    expect(await comment.json()).toEqual({});
    expect(comment.headers()["set-cookie"]).toBeUndefined();
    const entries = await admin.from("todo_entries").select("id").eq("todo_id", todo.id).eq("body", "First comment");
    if (entries.error) throw entries.error;
    expect(entries.data).toHaveLength(1);
    const commentId = entries.data[0].id;
    const commentEdit = await request.post(`/api/form-saves/comments/${commentId}/edit`, {
      headers, multipart: { body: "Edited comment" },
    });
    expect(await commentEdit.json()).toEqual({});
    expect(commentEdit.headers()["set-cookie"]).toBeUndefined();
    const blankComment = await request.post(`/api/form-saves/comments/${commentId}/edit`, {
      headers, multipart: { body: " " },
    });
    expect((await blankComment.json()).error).toBeTruthy();
    const commentDelete = await request.post(`/api/form-saves/comments/${commentId}/delete`, {
      headers, multipart: { confirm: "yes" },
    });
    expect(await commentDelete.json()).toEqual({});
    expect(commentDelete.headers()["set-cookie"]).toBeUndefined();

    const attachment = await request.post(`/api/form-saves/todos/${todo.id}/attachments`, {
      headers, multipart: { name: "Example", address: "https://example.test/" },
    });
    expect(await attachment.json()).toEqual({});
    expect(attachment.headers()["set-cookie"]).toBeUndefined();
    const attachments = await admin.from("todo_attachments").select("id").eq("todo_id", todo.id);
    if (attachments.error) throw attachments.error;
    expect(attachments.data).toHaveLength(1);
    const attachmentDelete = await request.post(`/api/form-saves/attachments/${attachments.data[0].id}/delete`, {
      headers, multipart: { confirm: "yes" },
    });
    expect(await attachmentDelete.json()).toEqual({});
    expect(attachmentDelete.headers()["set-cookie"]).toBeUndefined();

    const invitedAddress = otherEmail;
    const invitation = await request.post(`/api/form-saves/todos/${todo.id}/invitations`, {
      headers, multipart: { email: invitedAddress },
    });
    expect((await invitation.json()).results[0]).toMatchObject({ email: invitedAddress, status: "created" });
    expect(invitation.headers()["set-cookie"]).toBeUndefined();
    const invites = await admin.from("todo_invites").select("id").eq("todo_id", todo.id);
    if (invites.error) throw invites.error;
    expect(invites.data).toHaveLength(1);
    const assignInvite = await request.post(`/api/form-saves/todos/${todo.id}/invite-assignment`, {
      headers, multipart: { invite: invites.data[0].id, assigned: "true" },
    });
    expect(await assignInvite.json()).toEqual({});
    expect(assignInvite.headers()["set-cookie"]).toBeUndefined();
    const assignOwner = await request.post(`/api/form-saves/todos/${todo.id}/assignment`, {
      headers, multipart: { user: ids[0], assigned: "true" },
    });
    expect(await assignOwner.json()).toEqual({});
    expect(assignOwner.headers()["set-cookie"]).toBeUndefined();
    const assignees = await admin.from("todo_assignees").select("user_id").eq("todo_id", todo.id);
    if (assignees.error) throw assignees.error;
    expect(assignees.data).toEqual([{ user_id: ids[0] }]);
    const otherLink = await admin.auth.admin.generateLink({ type: "magiclink", email: otherEmail });
    if (otherLink.error) throw otherLink.error;
    const otherAuth = createClient(url, publicKey, { auth: { autoRefreshToken: false, persistSession: false } });
    const otherSession = await otherAuth.auth.verifyOtp({ token_hash: otherLink.data.properties.hashed_token, type: "magiclink" });
    if (otherSession.error || !otherSession.data.session) throw otherSession.error ?? new Error("Could not sign in the invitee.");
    const unauthorizedStatus = await request.post(`/api/form-saves/todos/${todo.id}/status`, {
      headers: { ...headers, authorization: `Bearer ${otherSession.data.session.access_token}` },
      multipart: { status: "done" },
    });
    expect(unauthorizedStatus.ok()).toBe(false);
    expect(unauthorizedStatus.headers()["set-cookie"]).toBeUndefined();
    const unchangedTodo = await admin.from("todos").select("status").eq("id", todo.id).single();
    if (unchangedTodo.error) throw unchangedTodo.error;
    expect(unchangedTodo.data.status).toBe("open");
    const unauthorizedDelete = await request.post(`/api/form-saves/subtasks/${children.data[0].id}/delete`, {
      headers: { ...headers, authorization: `Bearer ${otherSession.data.session.access_token}` },
      multipart: { confirm: "yes" },
    });
    expect(unauthorizedDelete.status()).toBeGreaterThanOrEqual(400);
    expect(unauthorizedDelete.headers()["set-cookie"]).toBeUndefined();
    const deletedChild = await request.post(`/api/form-saves/subtasks/${children.data[0].id}/delete`, {
      headers, multipart: { confirm: "yes" },
    });
    expect(await deletedChild.json()).toEqual({});
    expect(deletedChild.headers()["set-cookie"]).toBeUndefined();
    const deletedRow = await admin.from("todos").select("id").eq("id", children.data[0].id);
    if (deletedRow.error) throw deletedRow.error;
    expect(deletedRow.data).toHaveLength(0);
    const accepted = await request.post(`/api/form-saves/invitations/todo/${invites.data[0].id}/accept`, {
      headers: { ...headers, authorization: `Bearer ${otherSession.data.session.access_token}` },
      multipart: { confirm: "yes" },
    });
    expect(await accepted.json()).toEqual({ destination: `/t/${todo.id}` });
    expect(accepted.headers()["set-cookie"]).toBeUndefined();
    const laterEmail = `later-${randomUUID()}@example.test`;
    const laterInvitation = await request.post(`/api/form-saves/todos/${todo.id}/invitations`, {
      headers, multipart: { email: laterEmail },
    });
    expect((await laterInvitation.json()).results[0].status).toBe("created");
    const laterInvite = await admin.from("todo_invites").select("id").eq("todo_id", todo.id).eq("invited_email", laterEmail).single();
    if (laterInvite.error) throw laterInvite.error;
    const withdrawn = await request.post(`/api/form-saves/invitations/todo/${laterInvite.data.id}/withdraw`, {
      headers, multipart: { confirm: "yes" },
    });
    expect(await withdrawn.json()).toEqual({});
    expect(withdrawn.headers()["set-cookie"]).toBeUndefined();
    const withdrawnRow = await admin.from("todo_invites").select("revoked_at").eq("id", laterInvite.data.id).single();
    if (withdrawnRow.error) throw withdrawnRow.error;
    expect(withdrawnRow.data.revoked_at).toBeTruthy();
    const invalidEmail = await request.post(`/api/form-saves/todos/${todo.id}/invite-and-assign`, {
      headers, multipart: { email: "not an address" },
    });
    expect((await invalidEmail.json()).error).toBeTruthy();
    expect(invalidEmail.headers()["set-cookie"]).toBeUndefined();
    const todoLink = await request.post(`/api/form-saves/todos/${todo.id}/link/replace`, {
      headers, multipart: { confirm: "yes" },
    });
    const todoLinkPath: string = (await todoLink.json()).path;
    expect(todoLinkPath).toMatch(/^\/s\//);
    expect(todoLink.headers()["set-cookie"]).toBeUndefined();
    const todoLinkToken = todoLinkPath.slice("/s/".length);
    for (const [action, destination] of [["accept", "/"], ["reject", todoLinkPath]]) {
      const response = await request.post(`/api/form-saves/shares/todo/${action}`, {
        headers: { ...headers, authorization: `Bearer ${otherSession.data.session.access_token}` },
        multipart: { token: todoLinkToken },
      });
      expect(await response.json()).toEqual({ destination });
      expect(response.headers()["set-cookie"]).toBeUndefined();
    }
    const disableTodoLink = await request.post(`/api/form-saves/todos/${todo.id}/link/disable`, {
      headers, multipart: { confirm: "yes" },
    });
    expect(await disableTodoLink.json()).toEqual({});
    expect(disableTodoLink.headers()["set-cookie"]).toBeUndefined();

    const invalid = await request.post("/api/form-saves/todos", {
      headers: { ...headers, authorization: "Bearer invalid" }, multipart: { title: "Not saved" },
    });
    expect(invalid.status()).toBe(401);
    expect(invalid.headers()["set-cookie"]).toBeUndefined();
    const expiredTitle = `Expired save ${randomUUID()}`;
    const expired = await request.post("/api/form-saves/todos", {
      headers: { ...headers, authorization: `Bearer ${localAccessToken(url, ids[0], email, -60)}` },
      multipart: { title: expiredTitle },
    });
    expect(expired.status()).toBe(401);
    expect(expired.headers()["set-cookie"]).toBeUndefined();
    const expiredRows = await admin.from("todos").select("id").eq("owner_id", ids[0]).eq("title", expiredTitle);
    if (expiredRows.error) throw expiredRows.error;
    expect(expiredRows.data).toHaveLength(0);
    const malformedTitle = `Malformed save ${randomUUID()}`;
    const malformed = await request.post("/api/form-saves/todos", {
      headers: { ...headers, "content-type": "multipart/form-data; boundary=missing" },
      data: `title=${malformedTitle}`,
    });
    expect(malformed.status()).toBe(400);
    expect(malformed.headers()["set-cookie"]).toBeUndefined();
    const malformedRows = await admin.from("todos").select("id").eq("owner_id", ids[0]).eq("title", malformedTitle);
    if (malformedRows.error) throw malformedRows.error;
    expect(malformedRows.data).toHaveLength(0);
    const crossOrigin = await request.post("/api/form-saves/todos", {
      headers: { ...headers, origin: "https://other.example" }, multipart: { title: "Not saved" },
    });
    expect(crossOrigin.status()).toBe(403);
    expect(crossOrigin.headers()["set-cookie"]).toBeUndefined();

    const board = await admin.from("boards").insert({ user_id: ids[1], name: "Private", color: "yellow", position: 0 }).select("id").single();
    if (board.error) throw board.error;
    const partialTitle = `Atomic save ${randomUUID()}`;
    const atomicFailure = await request.post("/api/form-saves/todos", {
      headers, multipart: { title: partialTitle, board: board.data.id, frame: "heart", size: "large" },
    });
    expect((await atomicFailure.json()).error).toBeTruthy();
    expect(atomicFailure.headers()["set-cookie"]).toBeUndefined();
    const partialCard = await admin.from("todos").select("id").eq("owner_id", ids[0]).eq("title", partialTitle);
    if (partialCard.error) throw partialCard.error;
    expect(partialCard.data).toHaveLength(0);
    for (const [setting, value] of [["name", "Not authorized"], ["color", "pink"], ["surface", "grid"], ["tint", "sage"]]) {
      const response = await request.post(`/api/form-saves/boards/${setting}`, {
        headers, multipart: { board: board.data.id, value },
      });
      if (response.ok()) expect((await response.json()).error).toBeTruthy();
      expect(response.headers()["set-cookie"]).toBeUndefined();
    }
    const unauthorizedSort = await request.post("/api/form-saves/boards/sort", {
      headers, multipart: { sort: "title", board: board.data.id, guest: "false" },
    });
    expect(unauthorizedSort.ok()).toBe(false);
    expect(unauthorizedSort.headers()["set-cookie"]).toBeUndefined();
    const privateBoard = await admin.from("boards").select("name, color, surface, surface_tint, sort").eq("id", board.data.id).single();
    if (privateBoard.error) throw privateBoard.error;
    expect(privateBoard.data).toMatchObject({ name: "Private", color: "yellow", surface: "dots", surface_tint: "natural", sort: "newest" });
    const deletePrivate = await request.post(`/api/form-saves/boards/${board.data.id}/delete`, {
      headers, multipart: { confirm: "yes" },
    });
    expect(deletePrivate.ok()).toBe(false);
    expect(deletePrivate.headers()["set-cookie"]).toBeUndefined();
    const unauthorized = await request.post("/api/form-saves/todos", {
      headers, multipart: { title: "Not saved", sharedBoard: "true", board: board.data.id },
    });
    expect((await unauthorized.json()).error).toBeTruthy();
    expect(unauthorized.headers()["set-cookie"]).toBeUndefined();
    const absent = await admin.from("todos").select("id").eq("title", "Not saved").eq("owner_id", ids[0]);
    if (absent.error) throw absent.error;
    expect(absent.data).toHaveLength(0);

    const boardName = `Tracked board ${randomUUID().slice(0, 8)}`;
    const added = await request.post("/api/form-saves/boards", {
      headers, multipart: { name: boardName, color: "blue", surface: "dots", tint: "natural" },
    });
    const addedBoard = await added.json();
    expect(addedBoard.id).toBeTruthy();
    expect(added.headers()["set-cookie"]).toBeUndefined();
    for (const [setting, value] of [["name", "Renamed"], ["color", "pink"], ["surface", "grid"], ["tint", "natural"]]) {
      const response = await request.post(`/api/form-saves/boards/${setting}`, {
        headers, multipart: { board: addedBoard.id, value },
      });
      expect(response.status()).toBe(200);
      expect((await response.json()).error).toBeUndefined();
      expect(response.headers()["set-cookie"]).toBeUndefined();
    }
    const storedBoard = await admin.from("boards").select("name, color, surface").eq("id", addedBoard.id).single();
    if (storedBoard.error) throw storedBoard.error;
    expect(storedBoard.data).toMatchObject({ name: "Renamed", color: "pink", surface: "grid" });
    const badSetting = await request.post("/api/form-saves/boards/color", {
      headers, multipart: { board: addedBoard.id, value: "invalid" },
    });
    expect(badSetting.status()).toBe(400);
    expect(badSetting.headers()["set-cookie"]).toBeUndefined();
    const shared = await request.post(`/api/form-saves/boards/${addedBoard.id}/share`, {
      headers, multipart: { confirm: "yes" },
    });
    expect(await shared.json()).toEqual({});
    expect(shared.headers()["set-cookie"]).toBeUndefined();
    const sharedSetting = await request.post(`/api/form-saves/boards/${addedBoard.id}/shared-setting`, {
      headers, multipart: { setting: "color", value: "yellow" },
    });
    expect(await sharedSetting.json()).toEqual({});
    expect(sharedSetting.headers()["set-cookie"]).toBeUndefined();
    const sharedBoard = await admin.from("boards").select("color, is_shared").eq("id", addedBoard.id).single();
    if (sharedBoard.error) throw sharedBoard.error;
    expect(sharedBoard.data).toMatchObject({ color: "yellow", is_shared: true });
    const member = await admin.from("board_members").insert({ board_id: addedBoard.id, user_id: ids[1] });
    if (member.error) throw member.error;
    const role = await request.post(`/api/form-saves/boards/${addedBoard.id}/members/role`, {
      headers, multipart: { user: ids[1], role: "admin" },
    });
    expect(await role.json()).toEqual({});
    expect(role.headers()["set-cookie"]).toBeUndefined();
    const leftBoard = await request.post(`/api/form-saves/boards/${addedBoard.id}/leave`, {
      headers: { ...headers, authorization: `Bearer ${otherSession.data.session.access_token}` },
      multipart: { confirm: "yes" },
    });
    expect(await leftBoard.json()).toEqual({ destination: "/" });
    expect(leftBoard.headers()["set-cookie"]).toBeUndefined();
    const boardSharing = await request.post(`/api/form-saves/boards/${addedBoard.id}/sharing`, {
      headers, multipart: { setting: "order", value: "true" },
    });
    expect(await boardSharing.json()).toEqual({});
    expect(boardSharing.headers()["set-cookie"]).toBeUndefined();
    const boardLink = await request.post(`/api/form-saves/boards/${addedBoard.id}/link/replace`, {
      headers, multipart: { confirm: "yes" },
    });
    const boardLinkPath: string = (await boardLink.json()).path;
    expect(boardLinkPath).toMatch(/^\/board-invite\//);
    expect(boardLink.headers()["set-cookie"]).toBeUndefined();
    const boardLinkToken = boardLinkPath.slice("/board-invite/".length);
    for (const [action, destination] of [["decline", "/"], ["accept", `/b/${addedBoard.id}?joined=1`]]) {
      const response = await request.post(`/api/form-saves/shares/board/${action}`, {
        headers: { ...headers, authorization: `Bearer ${otherSession.data.session.access_token}` },
        multipart: { token: boardLinkToken },
      });
      expect(await response.json()).toEqual({ destination });
      expect(response.headers()["set-cookie"]).toBeUndefined();
    }
    const disableBoardLink = await request.post(`/api/form-saves/boards/${addedBoard.id}/link/disable`, {
      headers, multipart: { confirm: "yes" },
    });
    expect(await disableBoardLink.json()).toEqual({});
    expect(disableBoardLink.headers()["set-cookie"]).toBeUndefined();
    const invalidBoardInvite = await request.post(`/api/form-saves/boards/${addedBoard.id}/invitations`, {
      headers, multipart: { email: "invalid" },
    });
    expect(await invalidBoardInvite.json()).toEqual({ status: "invalid" });
    expect(invalidBoardInvite.headers()["set-cookie"]).toBeUndefined();
    const leave = await request.post(`/api/form-saves/todos/${todo.id}/leave`, {
      headers: { ...headers, authorization: `Bearer ${otherSession.data.session.access_token}` },
      multipart: { confirm: "yes" },
    });
    expect(await leave.json()).toEqual({ destination: "/" });
    expect(leave.headers()["set-cookie"]).toBeUndefined();
    const deletedTodo = await request.post(`/api/form-saves/todos/${todo.id}/delete`, {
      headers, multipart: { confirm: "yes" },
    });
    expect(await deletedTodo.json()).toEqual({ destination: "/" });
    expect(deletedTodo.headers()["set-cookie"]).toBeUndefined();
    const deletedBoard = await request.post(`/api/form-saves/boards/${addedBoard.id}/delete-shared`, {
      headers, multipart: { confirm: "yes" },
    });
    expect(await deletedBoard.json()).toEqual({ destination: "/" });
    expect(deletedBoard.headers()["set-cookie"]).toBeUndefined();
  } finally {
    for (const id of ids) {
      const { error } = await admin.auth.admin.deleteUser(id);
      if (error) throw error;
    }
  }
});
