// Safe for client and server. The one season challenge: change it here.
export const SEASON = {
  title: "All 5 Pune routes before 31 March 2027",
  badge: "Pune 5 complete",
  /** Last day that counts, YYYY-MM-DD (India time). */
  endsOn: "2027-03-31",
  routes: ["kharadi-tamhini-ghat", "lavasa", "varandha-ghat", "malshej-ghat", "mahabaleshwar"],
} as const;

/** Counts verified stamps only: a route counts when it was first checked in on or before the last day. */
export function seasonProgress(stamps: Record<string, { first: string }>): { done: number; total: number; complete: boolean } {
  const done = SEASON.routes.filter((r) => Object.hasOwn(stamps, r) && stamps[r].first <= SEASON.endsOn).length;
  return { done, total: SEASON.routes.length, complete: done === SEASON.routes.length };
}

/** "2026-11-28" -> "28 Nov 2026" */
export function dayText(day: string): string {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}
