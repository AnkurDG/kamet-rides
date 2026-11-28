// Rider hazard reports ("animals on this bend", "gravel on hairpin 4").
// Server-only. Reports start as pending, go public only after a moderator approves them,
// and expire unless other riders confirm they are still there.
import { getRoute, listRoutes } from "./catalog";
import { hmac, randomId } from "./crypto";
import { cumulativeKm, pointAtKm, snapToLine, type LonLat } from "./geo";
import { REPORT_KINDS, reportLabel, type ReportKind } from "./reportKinds";
import { store } from "./store";

export { REPORT_KINDS, type ReportKind };

/** Days a report stays up after it was made or last confirmed. */
export const LIFE_DAYS = 21;
/** How far from the road a GPS-placed report may be. */
const MAX_OFF_KM = 0.5;
const DAY = 24 * 3600 * 1000;

export interface Report {
  id: string;
  /** Client id, so a report retried from an offline queue is stored once. */
  cid: string;
  route: string;
  km: number;
  at: LonLat;
  kind: ReportKind;
  note?: string;
  userId: string;
  createdAt: string;
  expiresAt: string;
  status: "pending" | "approved" | "rejected";
  /** User ids of riders who confirmed it is still there. */
  confirms: string[];
}

/** What pages and the map receive: no user ids. */
export interface PublicReport {
  id: string;
  km: number;
  kind: ReportKind;
  label: string;
  note?: string;
  createdAt: string;
  confirms: number;
}

/** One hash per route: field = report id. Confirmations sit in their own hash, so no write replaces another rider's. */
const key = (route: string) => `reports:${route}`;
const confirmKey = (route: string) => `report-confirms:${route}`;

export type StoredReport = Omit<Report, "confirms">;

/** The same rider and client id always give the same id, so offline retries are stored once. */
export const reportId = (userId: string, cid: string) => hmac(`report:${userId}:${cid}`).slice(0, 16);

export async function allReports(route: string): Promise<Report[]> {
  const [stored, confirms] = await Promise.all([store().hgetall<StoredReport>(key(route)), store().hgetall<string>(confirmKey(route))]);
  return Object.values(stored)
    .map((r) => {
      const mine = Object.entries(confirms).filter(([f]) => f.startsWith(`${r.id}:`));
      // Each confirmation keeps the report up for LIFE_DAYS from when it was made.
      const expires = Math.max(Date.parse(r.expiresAt), ...mine.map(([, at]) => Date.parse(at) + LIFE_DAYS * DAY));
      return { ...r, confirms: mine.map(([f]) => f.slice(r.id.length + 1)), expiresAt: new Date(expires).toISOString() };
    })
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

/** Keep the hash small: drop rejected and expired reports 60 days after they expire. */
async function prune(route: string): Promise<void> {
  const cutoff = Date.now() - 60 * DAY;
  for (const r of await allReports(route)) {
    if (r.status === "pending" || Date.parse(r.expiresAt) > cutoff) continue;
    await store().hdel(key(route), r.id);
    if (r.confirms.length) await store().hdel(confirmKey(route), ...r.confirms.map((u) => `${r.id}:${u}`));
  }
}

export function isLive(r: Report, now = Date.now()): boolean {
  return r.status === "approved" && Date.parse(r.expiresAt) > now;
}

export function toPublic(r: Report): PublicReport {
  return { id: r.id, km: r.km, kind: r.kind, label: reportLabel(r.kind), note: r.note, createdAt: r.createdAt, confirms: r.confirms.length };
}

export async function liveReports(route: string): Promise<PublicReport[]> {
  return (await allReports(route)).filter((r) => isLive(r)).sort((a, b) => a.km - b.km).map(toPublic);
}

/** Puts a report on the route, from a GPS point or from a km the rider typed. */
export function placeOnRoute(slug: string, input: { at?: LonLat; km?: number }): { km: number; at: LonLat } | { error: string } {
  const route = getRoute(slug);
  if (!route) return { error: "Unknown route." };
  const cum = cumulativeKm(route.geo.line, route.kmOneWay);
  if (input.at) {
    const snap = snapToLine(input.at, route.geo.line, cum);
    if (snap.offKm > MAX_OFF_KM) return { error: `That spot is ${snap.offKm.toFixed(1)} km from this route. Report it from the road, or pick the km instead.` };
    return { km: Math.round(snap.alongKm * 10) / 10, at: input.at };
  }
  if (typeof input.km === "number" && input.km >= 0 && input.km <= route.kmOneWay) {
    const km = Math.round(input.km * 10) / 10;
    return { km, at: pointAtKm(route.geo.line, cum, km) };
  }
  return { error: "Say where: use GPS, or pick the km on the route." };
}

export function cleanNote(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  // Single line, no control characters, short.
  const s = raw.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 140);
  return s || undefined;
}

export async function createReport(input: {
  route: string;
  userId: string;
  kind: ReportKind;
  note?: string;
  km: number;
  at: LonLat;
  cid: string;
}): Promise<Report> {
  const now = Date.now();
  const r: StoredReport = {
    id: reportId(input.userId, input.cid),
    cid: input.cid,
    route: input.route,
    km: input.km,
    at: [Math.round(input.at[0] * 1e5) / 1e5, Math.round(input.at[1] * 1e5) / 1e5],
    kind: input.kind,
    note: input.note,
    userId: input.userId,
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + LIFE_DAYS * DAY).toISOString(),
    status: "pending",
  };
  if (!(await store().hsetnx(key(input.route), r.id, r))) {
    const old = await store().hget<StoredReport>(key(input.route), r.id);
    if (old) return { ...old, confirms: [] };
  }
  await prune(input.route);
  return { ...r, confirms: [] };
}

/** A rider says the hazard is still there: it stays up for another LIFE_DAYS from now. */
export async function confirmReport(route: string, id: string, userId: string): Promise<"ok" | "missing" | "own" | "already"> {
  const r = (await allReports(route)).find((x) => x.id === id);
  if (!r || !isLive(r)) return "missing";
  if (r.userId === userId) return "own";
  return (await store().hsetnx(confirmKey(route), `${id}:${userId}`, new Date().toISOString())) ? "ok" : "already";
}

export async function moderateReport(route: string, id: string, action: "approve" | "reject"): Promise<boolean> {
  const r = (await allReports(route)).find((x) => x.id === id);
  if (!r) return false;
  const { confirms: _confirms, ...rest } = r;
  const next: StoredReport = { ...rest, status: action === "approve" ? "approved" : "rejected" };
  if (action === "approve") next.expiresAt = new Date(Math.max(Date.parse(r.expiresAt), Date.now() + LIFE_DAYS * DAY)).toISOString();
  await store().hset(key(route), id, next);
  return true;
}

/** Account deletion: pending and rejected reports go, published ones stay without the rider's id. */
export async function forgetRider(userId: string): Promise<void> {
  for (const { slug } of listRoutes()) {
    for (const r of await allReports(slug)) {
      for (const u of r.confirms) {
        if (u !== userId) continue;
        // The confirmation still counts; only the link to the rider goes.
        const at = await store().hget<string>(confirmKey(slug), `${r.id}:${u}`);
        if (at) await store().hset(confirmKey(slug), `${r.id}:gone-${randomId(6)}`, at);
        await store().hdel(confirmKey(slug), `${r.id}:${u}`);
      }
      if (r.userId !== userId) continue;
      if (r.status !== "approved") await store().hdel(key(slug), r.id);
      else {
        const stored = await store().hget<StoredReport>(key(slug), r.id);
        if (stored) await store().hset(key(slug), r.id, { ...stored, userId: "", cid: "" });
      }
    }
  }
}

/** Everything for the moderator: pending first, then what is live. */
export async function reportsForModeration(): Promise<{ pending: Report[]; live: Report[] }> {
  const pending: Report[] = [];
  const live: Report[] = [];
  for (const r of listRoutes()) {
    for (const rep of await allReports(r.slug)) {
      if (rep.status === "pending") pending.push(rep);
      else if (isLive(rep)) live.push(rep);
    }
  }
  return { pending: pending.sort((a, b) => a.createdAt.localeCompare(b.createdAt)), live };
}
