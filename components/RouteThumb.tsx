import { cumulativeKm, type LonLat } from "@/lib/geo";

/** Static mini map for route cards: the whole route, with the best stretch in yellow. Server-rendered, no JS. */
export default function RouteThumb({
  line,
  kmOneWay,
  highlight,
}: {
  line: LonLat[];
  kmOneWay: number;
  highlight: { fromKm: number; toKm: number };
}) {
  const K = Math.cos((line[0][1] * Math.PI) / 180);
  const pts = line.map(([lon, lat]) => [lon * K, -lat] as const);
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const x0 = Math.min(...xs);
  const y0 = Math.min(...ys);
  const w = Math.max(...xs) - x0 || 1;
  const h = Math.max(...ys) - y0 || 1;
  const W = 300;
  const H = 130;
  const s = Math.min((W - 30) / w, (H - 30) / h);
  const ox = (W - w * s) / 2;
  const oy = (H - h * s) / 2;
  const P = (p: readonly [number, number]) => `${((p[0] - x0) * s + ox).toFixed(1)} ${((p[1] - y0) * s + oy).toFixed(1)}`;
  const cum = cumulativeKm(line, kmOneWay);
  const all = "M" + pts.map(P).join("L");
  const seg = pts.filter((_, i) => cum[i] >= highlight.fromKm && cum[i] <= highlight.toKm);
  return (
    <svg className="mini" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      <path d={all} fill="none" stroke="var(--go)" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
      {seg.length > 1 && (
        <path d={"M" + seg.map(P).join("L")} fill="none" stroke="var(--hl)" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
      )}
      <circle cx={P(pts[0]).split(" ")[0]} cy={P(pts[0]).split(" ")[1]} r={4} fill="var(--text)" />
    </svg>
  );
}
