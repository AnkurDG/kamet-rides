import { NextResponse } from "next/server";
import { LIMITS } from "@/lib/config";
import { clientIp, fail, overLimit, readJson, sameOrigin } from "@/lib/http";
import { currentUser } from "@/lib/session";
import { store } from "@/lib/store";
import { saveUser } from "@/lib/users";

/** Adds the signed-in rider to the membership waitlist. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("Bad request", 403);
  const user = await currentUser();
  if (!user) return fail("Sign in first.", 401);
  if (await overLimit(`waitlist:${clientIp(req)}`, LIMITS.waitlistPerIpHour, 3600)) return fail("Too many requests.", 429);
  const raw = (await readJson(req)).bike;
  const bike = typeof raw === "string" ? raw.trim().slice(0, 60) : undefined;
  const first = !user.waitlist;
  user.waitlist = { at: user.waitlist?.at ?? new Date().toISOString(), bike: bike || user.waitlist?.bike };
  await saveUser(user);
  if (first) await store().push("waitlist", { email: user.email, bike: user.waitlist.bike, at: user.waitlist.at });
  return NextResponse.json({ ok: true });
}
