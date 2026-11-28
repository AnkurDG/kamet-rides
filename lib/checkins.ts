// Ride check-ins: after a ride, a rider says how the road was and whether it was worth it.
// Server-only. One check-in per rider per route; a newer ride replaces the older one.
// The road state and yes/no count at once (nothing to abuse beyond one vote per account);
// the typed tip is shown only after a moderator approves it.
import { listRoutes } from "./catalog";
import { randomId } from "./crypto";
import { BACKDATE_DAYS, daysAgo, ROAD_STATES, type RoadState } from "./roadStates";
import { store } from "./store";

/** Road condition is only quoted from rides this recent. */
export const ROAD_FRESH_DAYS = 30;
/** "Would ride again" counts rides from the last year. */
export const AGAIN_DAYS = 365;
const TIP_DAYS = 180;

export interface Checkin {
  id: string;
  userId: string;
  route: string;
  /** Day ridden, YYYY-MM-DD (India time). */
  rodeOn: string;
  road: RoadState;
  again: boolean;
  tip?: string;
  tipStatus?: "pending" | "approved" | "rejected";
  /** Day the tip was ridden, kept when a later check-in has no new tip. */
  tipOn?: string;
  updatedAt: string;
  /** Every day the rider has logged, oldest first. */
  days?: string[];
}

export interface CheckinSummary {
  /** Most common state among recent rides; ties go to the worse one. Null when nothing recent. */
  road: RoadState | null;
  recent: number;
  lastRodeOn: string | null;
  again: number;
  riders: number;
  tips: { id: string; tip: string; rodeOn: string }[];
}

const key = (route: string) => `checkins:${route}`;

/** One hash per route: field = rider id. */
export async function allCheckins(route: string): Promise<Checkin[]> {
  return Object.values(await store().hgetall<Checkin>(key(route)));
}

/** A ride date must be a real day, not in the future and not older than the backdate limit. */
export function validRideDate(raw: unknown, now = Date.now()): raw is string {
  if (typeof raw !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) return false;
  const t = Date.parse(raw);
  if (Number.isNaN(t) || new Date(t).toISOString().slice(0, 10) !== raw) return false;
  const d = daysAgo(raw, now);
  return d >= 0 && d <= BACKDATE_DAYS;
}

export async function getCheckin(route: string, userId: string): Promise<Checkin | null> {
  return store().hget<Checkin>(key(route), userId);
}

export async function saveCheckin(input: {
  route: string;
  userId: string;
  rodeOn: string;
  road: RoadState;
  again: boolean;
  tip?: string;
}): Promise<Checkin> {
  const old = (await store().hget<Checkin>(key(input.route), input.userId)) ?? undefined;
  const days = [...new Set([...(old ? (old.days ?? [old.rodeOn]) : []), input.rodeOn])].sort().slice(-200);
  // An older ride arriving late (for example from the offline queue) only adds its day.
  if (old && old.rodeOn > input.rodeOn) {
    const kept = { ...old, days };
    await store().hset(key(input.route), input.userId, kept);
    return kept;
  }

  const next: Checkin = {
    id: old?.id ?? randomId(9),
    userId: input.userId,
    route: input.route,
    rodeOn: input.rodeOn,
    road: input.road,
    again: input.again,
    updatedAt: new Date().toISOString(),
    days,
  };
  if (input.tip && input.tip !== old?.tip) {
    next.tip = input.tip;
    next.tipStatus = "pending";
    next.tipOn = input.rodeOn;
  } else if (old?.tip) {
    next.tip = old.tip;
    next.tipStatus = old.tipStatus;
    next.tipOn = input.tip ? input.rodeOn : old.tipOn;
  }
  await store().hset(key(input.route), input.userId, next);
  return next;
}

export function summarize(list: Checkin[], now = Date.now()): CheckinSummary {
  const recent = list.filter((c) => daysAgo(c.rodeOn, now) <= ROAD_FRESH_DAYS);
  const year = list.filter((c) => daysAgo(c.rodeOn, now) <= AGAIN_DAYS);
  const count = (s: RoadState) => recent.filter((c) => c.road === s).length;
  // Worst first, so a tie reports the worse condition.
  const order: RoadState[] = ["bad", "patchy", "good"];
  const road = recent.length ? order.reduce((best, s) => (count(s) > count(best) ? s : best), order[0]) : null;
  const tips = list
    .filter((c) => c.tip && c.tipStatus === "approved" && daysAgo(c.tipOn ?? c.rodeOn, now) <= TIP_DAYS)
    .map((c) => ({ id: c.id, tip: c.tip!, rodeOn: c.tipOn ?? c.rodeOn }))
    .sort((a, b) => b.rodeOn.localeCompare(a.rodeOn))
    .slice(0, 5);
  return {
    road,
    recent: recent.length,
    lastRodeOn: list.reduce<string | null>((m, c) => (!m || c.rodeOn > m ? c.rodeOn : m), null),
    again: year.filter((c) => c.again).length,
    riders: year.length,
    tips,
  };
}

export async function routeSummary(route: string): Promise<CheckinSummary> {
  return summarize(await allCheckins(route));
}

/** "Road: good · last ridden 3 days ago · 9 of 10 would ride again" */
export function summaryLine(s: CheckinSummary, ago: (d: string) => string): string | null {
  if (!s.lastRodeOn) return null;
  const parts = [s.road ? `Road: ${ROAD_STATES[s.road].toLowerCase()}` : "No recent road update", `last ridden ${ago(s.lastRodeOn)}`];
  if (s.riders) parts.push(`${s.again} of ${s.riders} would ride again`);
  return parts.join(" · ");
}

export async function moderateTip(route: string, id: string, action: "approve" | "reject"): Promise<boolean> {
  const c = (await allCheckins(route)).find((x) => x.id === id);
  if (!c?.tip) return false;
  await store().hset(key(route), c.userId, { ...c, tipStatus: action === "approve" ? "approved" : "rejected" });
  return true;
}

export async function tipsForModeration(): Promise<{ pending: Checkin[]; live: Checkin[] }> {
  const pending: Checkin[] = [];
  const live: Checkin[] = [];
  for (const r of listRoutes()) {
    for (const c of await allCheckins(r.slug)) {
      if (!c.tip) continue;
      if (c.tipStatus === "pending") pending.push(c);
      else if (c.tipStatus === "approved" && daysAgo(c.tipOn ?? c.rodeOn) <= TIP_DAYS) live.push(c);
    }
  }
  return { pending: pending.sort((a, b) => a.updatedAt.localeCompare(b.updatedAt)), live };
}
