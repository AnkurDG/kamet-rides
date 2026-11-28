// Server-only. Simple daily counts: page views and Google Maps taps. No cookies, nothing about the person.
import { riddenRoutes } from "./catalog";
import { todayIst } from "./roadStates";
import { store } from "./store";

const PAGES = ["/", "/routes", "/passport", "/login"];
const key = (day: string) => `stats:${day}`;

/** The counter name for a hit, or null for anything we do not count. Keeps junk out of the store. */
export function hitField(event: unknown, value: unknown): string | null {
  if (typeof value !== "string") return null;
  const slugs = riddenRoutes().map((r) => r.slug);
  if (event === "view") return PAGES.includes(value) || slugs.some((s) => value === `/routes/${s}`) ? `view:${value}` : null;
  if (event === "maps") return slugs.includes(value) ? `maps:${value}` : null;
  return null;
}

export async function recordHit(field: string): Promise<void> {
  await store().hincr(key(todayIst()), field);
}

export interface Day {
  day: string;
  views: number;
  mapsTaps: number;
  counts: Record<string, number>;
}

export async function recentStats(days = 14): Promise<Day[]> {
  const out: Day[] = [];
  for (let i = 0; i < days; i++) {
    const day = todayIst(Date.now() - i * 86400000);
    const counts = await store().hgetall<number>(key(day));
    const sum = (prefix: string) => Object.entries(counts).reduce((t, [k, v]) => (k.startsWith(prefix) ? t + Number(v) : t), 0);
    out.push({ day, views: sum("view:"), mapsTaps: sum("maps:"), counts });
  }
  return out;
}
