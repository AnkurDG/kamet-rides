import { NextResponse } from "next/server";
import { fail, sameOrigin } from "@/lib/http";
import { currentUser, endSession } from "@/lib/session";
import { saveUser } from "@/lib/users";

/** Signs this account out on every device, this one included. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("Bad request", 403);
  const user = await currentUser();
  if (!user) return fail("Sign in first.", 401);
  user.sessionVersion = (user.sessionVersion ?? 0) + 1;
  await saveUser(user);
  await endSession();
  return NextResponse.json({ ok: true });
}
