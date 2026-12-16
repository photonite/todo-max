import { createHash, timingSafeEqual } from "node:crypto";
import { sendDueEmails } from "@/lib/notifications/send";

const digest = (s: string) => createHash("sha256").update(s).digest();

function authorized(request: Request) {
  const secret = process.env.NOTIFICATIONS_SECRET;
  const header = request.headers.get("authorization");
  if (!secret || !header?.startsWith("Bearer ")) return false;
  return timingSafeEqual(digest(header.slice(7)), digest(secret));
}

export async function POST(request: Request) {
  if (!authorized(request)) return new Response(null, { status: 401 });
  try {
    return Response.json(await sendDueEmails());
  } catch (e) {
    console.error(e);
    return new Response(null, { status: 500 });
  }
}
