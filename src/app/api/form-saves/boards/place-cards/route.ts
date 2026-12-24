import { authorizeSave, readSaveForm } from "@/lib/form-operations/save-request";
import { BATCH_LIMIT, isBoardId } from "@/lib/todos/boards";
import { placeCardsMutation, type Place } from "@/lib/todos/board-mutations";

// A place is "focus", a board id, or empty for none; Unsorted is only the absence of places.
const place = (value: FormDataEntryValue | null): Place | undefined =>
  value === "" ? null : value === "focus" || isBoardId(value) ? (value as string) : undefined;

export async function POST(request: Request) {
  const authorized = await authorizeSave(request);
  if (authorized.response) return authorized.response;
  const body = await readSaveForm(request);
  if (body.response) return body.response;
  const from = place(body.form.get("from"));
  const to = place(body.form.get("to"));
  const raw = body.form.get("ids");
  let ids: unknown;
  try { ids = typeof raw === "string" ? JSON.parse(raw) : undefined; } catch { ids = undefined; }
  if (from === undefined || to === undefined || from === to || !Array.isArray(ids) || !ids.length || ids.length > BATCH_LIMIT
    || !ids.every((id) => isBoardId(id))) {
    return new Response("Invalid cards", { status: 400 });
  }
  try {
    return Response.json({ cards: await placeCardsMutation(ids as string[], from, to, authorized.actor) });
  } catch {
    // A refusal of the whole call, such as a board the person is no longer on, is not worth trying again.
    return new Response("Couldn't move the cards", { status: 400 });
  }
}
