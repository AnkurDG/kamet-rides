import { NextResponse } from "next/server";
import { deleteAccount } from "@/lib/account";
import { fail, sameOrigin } from "@/lib/http";
import { currentUser, endSession } from "@/lib/session";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("Bad request", 403);
  const user = await currentUser();
  if (!user) return fail("Sign in first.", 401);
  await deleteAccount(user);
  await endSession();
  return NextResponse.json({ ok: true });
}
