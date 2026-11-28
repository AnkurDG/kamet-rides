// Safe for client and server.
export const ROAD_STATES = { good: "Good", patchy: "Patchy", bad: "Bad" } as const;
export type RoadState = keyof typeof ROAD_STATES;

/** How many days back a rider can log a ride. */
export const BACKDATE_DAYS = 14;
export const TIP_MAX = 140;

/** Today's date in India, as YYYY-MM-DD. */
export function todayIst(now = Date.now()): string {
  return new Date(now + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
}

export function daysAgo(date: string, now = Date.now()): number {
  return Math.round((Date.parse(todayIst(now)) - Date.parse(date)) / 86400000);
}

export function agoText(date: string, now = Date.now()): string {
  const d = daysAgo(date, now);
  return d <= 0 ? "today" : d === 1 ? "yesterday" : `${d} days ago`;
}
