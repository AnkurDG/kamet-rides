import { NextResponse } from "next/server";
import { moderateTip } from "@/lib/checkins";
import { adminEmails } from "@/lib/config";
import { fail, readJson, sameOrigin } from "@/lib/http";
import { currentUser } from "@/lib/session";

/** Approve or reject a rider's tip. Admins only (ADMIN_EMAILS). */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("Bad request", 403);
  const user = await currentUser();
  if (!user || !adminEmails().has(user.email)) return fail("Not allowed.", 403);
  const body = await readJson(req);
  const action = body.action;
  if (typeof body.route !== "string" || typeof body.id !== "string" || (action !== "approve" && action !== "reject")) return fail("Bad request");
  if (!(await moderateTip(body.route, body.id, action))) return fail("Not found.", 404);
  return NextResponse.json({ ok: true });
}
