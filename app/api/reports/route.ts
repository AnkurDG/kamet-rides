import { NextResponse } from "next/server";
import { getRiddenRoute } from "@/lib/catalog";
import { LIMITS } from "@/lib/config";
import { fail, overLimit, readJson, sameOrigin } from "@/lib/http";
import { isReportKind } from "@/lib/reportKinds";
import { cleanNote, createReport, placeOnRoute } from "@/lib/reports";
import { currentUser } from "@/lib/session";

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : undefined);

/** A rider reports a hazard. It stays private until a moderator approves it. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("Bad request", 403);
  const user = await currentUser();
  if (!user) return fail("Log in to report a hazard.", 401);
  const body = await readJson(req);

  const route = typeof body.route === "string" ? body.route : "";
  if (!getRiddenRoute(route)) return fail("Unknown route.");
  const kind = body.kind;
  if (!isReportKind(kind)) return fail("Pick what you saw.");
  const cid = typeof body.cid === "string" && /^[A-Za-z0-9_-]{8,40}$/.test(body.cid) ? body.cid : "";
  if (!cid) return fail("Bad request");

  const lat = num(body.lat);
  const lon = num(body.lon);
  const at = lat !== undefined && lon !== undefined && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? ([lon, lat] as [number, number]) : undefined;
  const placed = placeOnRoute(route, { at, km: num(body.km) });
  if ("error" in placed) return fail(placed.error);

  if (await overLimit(`report:${user.id}`, LIMITS.reportsPerUserDay, 86400)) return fail("That's a lot of reports for one day. Try again tomorrow.", 429);
  const r = await createReport({ route, userId: user.id, kind, note: cleanNote(body.note), km: placed.km, at: placed.at, cid });
  return NextResponse.json({ ok: true, km: r.km, status: r.status });
}
