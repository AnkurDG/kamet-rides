import { NextResponse } from "next/server";
import { issueCode } from "@/lib/codes";
import { emailLoginOn, LIMITS } from "@/lib/config";
import { sendLoginCode } from "@/lib/email";
import { clientIp, fail, overEmailLimit, overLimit, readJson, sameOrigin } from "@/lib/http";
import { normalizeEmail } from "@/lib/users";

/** Emails a 6-digit sign-in code. Works for new and existing accounts alike. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("Bad request", 403);
  if (!emailLoginOn()) return fail("Email sign-in is off for now. Continue with Google.", 403);
  const email = normalizeEmail((await readJson(req)).email);
  if (!email) return fail("Enter a valid email address.");
  if (await overLimit(`code-ip:${clientIp(req)}`, LIMITS.codeRequestsPerIpHour, 3600)) return fail("Too many requests. Try again later.", 429);
  if (await overEmailLimit("code-email", email, clientIp(req), LIMITS.codeRequestsPerEmailIpHour, LIMITS.codeRequestsPerEmailHour, 3600)) {
    return fail("Too many codes for this email. Try again in an hour.", 429);
  }
  const sent = await sendLoginCode(email, await issueCode(email));
  if (!sent) return fail("We could not send the email right now. Try again shortly.", 503);
  return NextResponse.json({ ok: true });
}
