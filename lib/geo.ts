// Safe for client and server. No network, so it works offline.

export type LonLat = [number, number];

const R = 6371;

export function haversineKm(a: LonLat, b: LonLat): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b[1] - a[1]);
  const dLon = toRad(b[0] - a[0]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a[1])) * Math.cos(toRad(b[1])) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Km along the line at each vertex, scaled so the last vertex equals totalKm (the road distance). */
export function cumulativeKm(line: LonLat[], totalKm: number): number[] {
  const cum = [0];
  for (let i = 1; i < line.length; i++) cum.push(cum[i - 1] + haversineKm(line[i - 1], line[i]));
  const scale = cum[cum.length - 1] > 0 ? totalKm / cum[cum.length - 1] : 1;
  return cum.map((c) => c * scale);
}

export interface Snap {
  /** Km from the start, along the route. */
  alongKm: number;
  /** Straight-line km from the point to the route. */
  offKm: number;
}

/** The point on the route at a given km from the start. */
export function pointAtKm(line: LonLat[], cum: number[], km: number): LonLat {
  const k = Math.max(0, Math.min(cum[cum.length - 1], km));
  let i = 1;
  while (i < cum.length - 1 && cum[i] < k) i++;
  const f = (k - cum[i - 1]) / (cum[i] - cum[i - 1] || 1);
  return [line[i - 1][0] + f * (line[i][0] - line[i - 1][0]), line[i - 1][1] + f * (line[i][1] - line[i - 1][1])];
}

/** Finds where a GPS point sits along the route. */
export function snapToLine(p: LonLat, line: LonLat[], cum: number[]): Snap {
  const kx = 111.32 * Math.cos((p[1] * Math.PI) / 180);
  const ky = 110.57;
  let best: Snap = { alongKm: 0, offKm: Infinity };
  for (let i = 0; i < line.length - 1; i++) {
    const ax = (line[i][0] - p[0]) * kx;
    const ay = (line[i][1] - p[1]) * ky;
    const bx = (line[i + 1][0] - p[0]) * kx;
    const by = (line[i + 1][1] - p[1]) * ky;
    const dx = bx - ax;
    const dy = by - ay;
    const len2 = dx * dx + dy * dy;
    const t = len2 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len2)) : 0;
    const off = Math.hypot(ax + t * dx, ay + t * dy);
    if (off < best.offKm) best = { offKm: off, alongKm: cum[i] + t * (cum[i + 1] - cum[i]) };
  }
  return best;
}
