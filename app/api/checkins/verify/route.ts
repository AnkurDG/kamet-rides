import { NextResponse } from "next/server";
import { getRiddenRoute } from "@/lib/catalog";
import { checkFix, checkpointsFor } from "@/lib/checkpoints";
import { LIMITS } from "@/lib/config";
import { fail, overLimit, readJson, sameOrigin } from "@/lib/http";
import { currentUser } from "@/lib/session";
import { recordVisit } from "@/lib/stamps";

const num = (v: unknown) => (typeof v === "number" ? v : NaN);

/** "Check in here": the distance is worked out here, whatever the page said. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("Bad request", 403);
  const user = await currentUser();
  if (!user) return fail("Log in to check in.", 401);
  if (await overLimit(`verify:${user.id}`, LIMITS.verifyTriesPerUserHour, 3600)) return fail("Too many check-ins. Try again later.", 429);
  const body = await readJson(req);
  const route = getRiddenRoute(typeof body.route === "string" ? body.route : "");
  if (!route) return fail("Unknown route.");

  const fix = { lat: num(body.lat), lon: num(body.lon), accuracy: num(body.accuracy), recordedAt: num(body.recordedAt) };
  const check = checkFix(fix, checkpointsFor(route));
  if (!check.ok) return fail(check.error);

  const { already, day, stamp } = await recordVisit(user.id, { route: route.slug, ...fix, checkpoint: check.checkpoint });
  return NextResponse.json({ ok: true, already, day, checkpoint: check.checkpoint, stamp });
}
