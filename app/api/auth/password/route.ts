import { NextResponse } from "next/server";
import { emailLoginOn, LIMITS } from "@/lib/config";
import { verifyPassword } from "@/lib/crypto";
import { clientIp, fail, overEmailLimit, overLimit, readJson, sameOrigin } from "@/lib/http";
import { startSession } from "@/lib/session";
import { getUserByEmail, normalizeEmail } from "@/lib/users";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("Bad request", 403);
  if (!emailLoginOn()) return fail("Email sign-in is off for now. Continue with Google.", 403);
  const body = await readJson(req);
  const email = normalizeEmail(body.email);
  const password = typeof body.password === "string" ? body.password.slice(0, 200) : "";
  if (!email || !password) return fail("Enter your email and password.");
  if (await overLimit(`pw-ip:${clientIp(req)}`, LIMITS.passwordTriesPerIp15Min, 900)) return fail("Too many tries. Try again later.", 429);
  if (await overEmailLimit("pw-email", email, clientIp(req), LIMITS.passwordTriesPerEmailIp15Min, LIMITS.passwordTriesPerEmail15Min, 900)) {
    return fail("Too many tries for this account. Wait 15 minutes or sign in with an email code.", 429);
  }
  const user = await getUserByEmail(email);
  if (!verifyPassword(password, user?.passwordHash) || !user) {
    return fail("Email or password is not right. No password yet? Use an email code.", 401);
  }
  await startSession(user);
  return NextResponse.json({ ok: true });
}
