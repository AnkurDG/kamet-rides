import { NextResponse } from "next/server";
import { getRiddenRoute } from "@/lib/catalog";
import { saveCheckin, validRideDate } from "@/lib/checkins";
import { LIMITS } from "@/lib/config";
import { fail, overLimit, readJson, sameOrigin } from "@/lib/http";
import { cleanNote } from "@/lib/reports";
import { BACKDATE_DAYS, ROAD_STATES, type RoadState } from "@/lib/roadStates";
import { currentUser } from "@/lib/session";

/** A rider logs how a route was. One per rider per route. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("Bad request", 403);
  const user = await currentUser();
  if (!user) return fail("Log in to add your ride.", 401);
  const body = await readJson(req);

  if (typeof body.route !== "string" || !getRiddenRoute(body.route)) return fail("Unknown route.");
  if (typeof body.road !== "string" || !Object.hasOwn(ROAD_STATES, body.road)) return fail("Say how the road was.");
  if (typeof body.again !== "boolean") return fail("Say if you would ride it again.");
  if (!validRideDate(body.rodeOn)) return fail(`Pick the day you rode, within the last ${BACKDATE_DAYS} days.`);
  if (await overLimit(`checkin:${user.id}`, LIMITS.checkinsPerUserDay, 86400)) return fail("Too many check-ins today.", 429);

  const saved = await saveCheckin({
    route: body.route,
    userId: user.id,
    rodeOn: body.rodeOn,
    road: body.road as RoadState,
    again: body.again,
    tip: cleanNote(body.tip),
  });
  return NextResponse.json({ ok: true, tipPending: saved.tipStatus === "pending" });
}
