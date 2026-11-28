import { NextResponse } from "next/server";
import { LIMITS } from "@/lib/config";
import { fail, overLimit, readJson, sameOrigin } from "@/lib/http";
import { confirmReport } from "@/lib/reports";
import { currentUser } from "@/lib/session";

const MESSAGES = {
  missing: "That report has expired or was removed.",
  own: "You made this report. Other riders confirm it.",
  already: "You already confirmed this one.",
};

/** "Still there": keeps a report up for another few weeks. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("Bad request", 403);
  const user = await currentUser();
  if (!user) return fail("Log in to confirm.", 401);
  const body = await readJson(req);
  if (typeof body.route !== "string" || typeof body.id !== "string") return fail("Bad request");
  if (await overLimit(`confirm:${user.id}`, LIMITS.confirmsPerUserHour, 3600)) return fail("Too many requests.", 429);
  const result = await confirmReport(body.route, body.id, user.id);
  if (result !== "ok") return fail(MESSAGES[result], result === "missing" ? 404 : 409);
  return NextResponse.json({ ok: true });
}
