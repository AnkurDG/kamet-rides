// Server-only. Verified check-ins and the stamps they add up to.
import { todayIst } from "./roadStates";
import { store } from "./store";

export interface Stamp {
  /** Days, YYYY-MM-DD, India time. */
  first: string;
  last: string;
  /** Number of days with a verified check-in. */
  count: number;
}

export interface Visit {
  route: string;
  day: string;
  lat: number;
  lon: number;
  accuracy: number;
  recordedAt: string;
  checkpoint: string;
}

/** One field per route per day, which is what limits a rider to one verified check-in a day. */
export const visitsKey = (userId: string) => `visits:${userId}`;
/** Field = route. */
export const stampsKey = (userId: string) => `stamps:${userId}`;

export async function recordVisit(
  userId: string,
  v: { route: string; lat: number; lon: number; accuracy: number; recordedAt: number; checkpoint: string },
): Promise<{ already: boolean; day: string; stamp: Stamp }> {
  const day = todayIst(v.recordedAt);
  const visit: Visit = { ...v, day, recordedAt: new Date(v.recordedAt).toISOString() };
  const added = await store().hsetnx(visitsKey(userId), `${v.route}:${day}`, visit);
  // Rebuilt from the visits every time, so a half-finished earlier request is repaired here.
  const days = Object.values(await store().hgetall<Visit>(visitsKey(userId)))
    .filter((x) => x.route === v.route)
    .map((x) => x.day)
    .sort();
  const stamp: Stamp = { first: days[0], last: days[days.length - 1], count: days.length };
  await store().hset(stampsKey(userId), v.route, stamp);
  return { already: !added, day, stamp };
}

export async function getStamps(userId: string): Promise<Record<string, Stamp>> {
  return store().hgetall<Stamp>(stampsKey(userId));
}
