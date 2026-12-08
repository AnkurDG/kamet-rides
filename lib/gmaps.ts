// Safe for client and server. Builds the link that opens a route in Google Maps. No API key.
import { cumulativeKm, pointAtKm, snapToLine, type LonLat } from "./geo";
import type { Route } from "./routes";

/** Mobile browsers allow three waypoints in a Maps link. */
export const MAX_WAYPOINTS = 3;
/** Two points closer than this along the road force the same thing, so one is enough. */
const SAME_SPOT_KM = 2;

/** Points that force our road, copied from `via` in scripts/routes.config.json. Keep them in step. */
export const VIA: Record<string, LonLat[]> = {
  "kharadi-tamhini-ghat": [],
  lavasa: [
    [73.67901, 18.51128],
    [73.54057, 18.45299],
  ],
  "varandha-ghat": [[73.84306, 18.15081]],
  "malshej-ghat": [
    [73.97329, 19.12029],
    [73.87719, 19.20945],
  ],
  mahabaleshwar: [
    [73.97665, 18.14791],
    [73.8913, 17.95199],
    [73.79927, 17.92395],
  ],
  "ratnagiri-ganpatipule": [
    [73.2879, 17.0513],
    [73.288, 17.0575],
  ],
  "kasara-trimbakeshwar": [
    [73.33, 19.45],
    [73.4736, 19.6482],
    [73.5651, 19.6953],
  ],
  "kolhapur-amba-ghat": [[73.9332, 16.9181]],
  "satara-kaas-koyna": [[73.818, 17.721]],
  "alibaug-murud": [
    [72.9273, 18.5471],
    [72.904, 18.4446],
  ],
};

type RouteLine = Pick<Route, "slug" | "kmOneWay" | "highlight"> & { geo: { line: LonLat[] } };

/** The best-stretch start plus the via points, in riding order, cut down to what a link can carry. */
export function routeWaypoints(route: RouteLine, vias: LonLat[] = VIA[route.slug] ?? []): LonLat[] {
  const { line } = route.geo;
  const cum = cumulativeKm(line, route.kmOneWay);
  const startKm = route.highlight.fromKm;
  const inside = (km: number) => km > SAME_SPOT_KM && km < route.kmOneWay - SAME_SPOT_KM;
  const picked = inside(startKm) ? [{ km: startKm, at: pointAtKm(line, cum, startKm) }] : [];
  let rest = vias
    .map((at) => ({ km: snapToLine(at, line, cum).alongKm, at }))
    .filter((v) => inside(v.km) && Math.abs(v.km - startKm) > SAME_SPOT_KM);
  // Take the via farthest from everything already fixed, so the points spread over the whole road.
  while (rest.length && picked.length < MAX_WAYPOINTS) {
    const fixed = [0, route.kmOneWay, ...picked.map((p) => p.km)];
    const gap = (km: number) => Math.min(...fixed.map((f) => Math.abs(f - km)));
    const best = rest.reduce((a, b) => (gap(b.km) > gap(a.km) ? b : a));
    rest = rest.filter((v) => v !== best);
    if (gap(best.km) > SAME_SPOT_KM) picked.push(best);
  }
  return picked.sort((a, b) => a.km - b.km).map((p) => p.at);
}

const latLon = ([lon, lat]: LonLat) => `${lat.toFixed(5)},${lon.toFixed(5)}`;

/** Opens the route preview, so the rider can add stops before starting. No origin: Maps uses where the rider is. */
export function mapsUrl(destination: LonLat, waypoints: LonLat[]): string {
  const q = new URLSearchParams({ api: "1", destination: latLon(destination) });
  if (waypoints.length) q.set("waypoints", waypoints.slice(0, MAX_WAYPOINTS).map(latLon).join("|"));
  q.set("travelmode", "two-wheeler");
  return `https://www.google.com/maps/dir/?${q}`;
}

/** Outbound: from the rider's location, along our road, to the turn-back point. */
export function routeMapsUrl(route: RouteLine): string {
  const { line } = route.geo;
  return mapsUrl(line[line.length - 1], routeWaypoints(route));
}
