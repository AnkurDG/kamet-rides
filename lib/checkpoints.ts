// Safe for client and server. The rule for a verified check-in. The server applies it; the page only previews it.
import { cumulativeKm, haversineKm, pointAtKm, type LonLat } from "./geo";
import type { Route } from "./routes";

/** How close to a checkpoint the fix must be. */
export const RADIUS_M = 300;
/** Fixes vaguer than this are refused. */
export const MAX_ACCURACY_M = 100;
/** How long a check-in may wait for signal. */
export const MAX_AGE_DAYS = 14;
/** Allowance for a phone clock that runs a little ahead. */
export const CLOCK_SKEW_MS = 5 * 60 * 1000;

export interface Checkpoint {
  name: string;
  at: LonLat;
}

export function checkpointsFor(route: Pick<Route, "kmOneWay" | "highlight"> & { geo: { line: LonLat[] } }): Checkpoint[] {
  const { line } = route.geo;
  const cum = cumulativeKm(line, route.kmOneWay);
  const at = (km: number) => pointAtKm(line, cum, km);
  return [
    { name: "Best stretch start", at: at(route.highlight.fromKm) },
    { name: "Best stretch end", at: at(route.highlight.toKm) },
    { name: "Turn-back point", at: at(route.kmOneWay) },
  ];
}

export interface Fix {
  lat: number;
  lon: number;
  /** Metres. */
  accuracy: number;
  /** When the phone took the fix, ms since 1970. */
  recordedAt: number;
}

export type FixCheck = { ok: true; checkpoint: string; distanceM: number } | { ok: false; error: string };

export function checkFix(fix: Fix, checkpoints: Checkpoint[], now = Date.now()): FixCheck {
  const { lat, lon, accuracy, recordedAt } = fix;
  if (![lat, lon, accuracy, recordedAt].every(Number.isFinite) || Math.abs(lat) > 90 || Math.abs(lon) > 180 || accuracy < 0) {
    return { ok: false, error: "That GPS reading is not usable. Try again." };
  }
  if (accuracy > MAX_ACCURACY_M) return { ok: false, error: `GPS is only accurate to ${Math.round(accuracy)} m. Move to open sky and try again.` };
  if (recordedAt > now + CLOCK_SKEW_MS) return { ok: false, error: "That check-in is dated in the future. Check your phone's clock." };
  if (recordedAt < now - MAX_AGE_DAYS * 86400000) return { ok: false, error: `That check-in is more than ${MAX_AGE_DAYS} days old.` };
  let best = { checkpoint: "", distanceM: Infinity };
  for (const c of checkpoints) {
    const distanceM = haversineKm([lon, lat], c.at) * 1000;
    if (distanceM < best.distanceM) best = { checkpoint: c.name, distanceM };
  }
  if (best.distanceM > RADIUS_M) {
    const far = best.distanceM < 1000 ? `${Math.round(best.distanceM)} m` : `${(best.distanceM / 1000).toFixed(1)} km`;
    return { ok: false, error: `You are ${far} from the nearest checkpoint. Check in at the best stretch or the turn-back point.` };
  }
  return { ok: true, ...best };
}
