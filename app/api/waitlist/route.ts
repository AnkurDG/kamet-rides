import { NextResponse } from "next/server";
import { LIMITS } from "@/lib/config";
import { clientIp, fail, overLimit, readJson, sameOrigin } from "@/lib/http";
import { currentUser } from "@/lib/session";
import { normalizeEmail, saveUser } from "@/lib/users";
import { joinAndroid, joinWaitlist } from "@/lib/waitlist";

/** Adds an email to the season pass waitlist. No account needed. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("Bad request", 403);
  if (await overLimit(`waitlist:${clientIp(req)}`, LIMITS.waitlistPerIpHour, 3600)) return fail("Too many requests. Try again later.", 429);
  const body = await readJson(req);
  // Hidden field that people never see; only form-filling bots complete it.
  if (typeof body.website === "string" && body.website) return NextResponse.json({ ok: true });
  const user = await currentUser();
  const email = user?.email ?? normalizeEmail(body.email);
  if (!email) return fail("Enter a valid email address.");
  if (body.interest === "android") {
    await joinAndroid(email);
    return NextResponse.json({ ok: true });
  }
  const bike = (typeof body.bike === "string" ? body.bike.trim().slice(0, 60) : "") || undefined;

  if (user) {
    const first = !user.waitlist;
    user.waitlist = { at: user.waitlist?.at ?? new Date().toISOString(), bike: bike ?? user.waitlist?.bike };
    await saveUser(user);
    if (first) await joinWaitlist(email, user.waitlist.bike);
  } else await joinWaitlist(email, bike);
  return NextResponse.json({ ok: true });
}
