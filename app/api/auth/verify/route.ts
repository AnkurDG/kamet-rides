import { NextResponse } from "next/server";
import { checkCode } from "@/lib/codes";
import { hashPassword } from "@/lib/crypto";
import { clientIp, fail, readJson, sameOrigin } from "@/lib/http";
import { startSession } from "@/lib/session";
import { findOrCreateUser, normalizeEmail, saveUser } from "@/lib/users";

/**
 * Signs in with an emailed code. With a password, it also sets that password,
 * which is how both sign-up with password and "forgot password" work.
 */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("Bad request", 403);
  const body = await readJson(req);
  const email = normalizeEmail(body.email);
  if (!email) return fail("Enter a valid email address.");
  const password = body.password;
  if (password !== undefined && (typeof password !== "string" || password.length < 8 || password.length > 200)) {
    return fail("Password must be at least 8 characters.");
  }

  const result = await checkCode(email, body.code, clientIp(req));
  if (result === "locked") return fail("Too many tries. Ask for a new code in 10 minutes.", 429);
  if (result === "expired") return fail("That code has expired. Ask for a new one.");
  if (result === "wrong") return fail("That code is not right.");

  const user = await findOrCreateUser(email);
  if (typeof password === "string") {
    user.passwordHash = hashPassword(password);
    // A new password signs out every other device.
    user.sessionVersion = (user.sessionVersion ?? 0) + 1;
    await saveUser(user);
  }
  await startSession(user);
  return NextResponse.json({ ok: true });
}
