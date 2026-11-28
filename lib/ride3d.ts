// "Ride view": a chase camera that follows the rider over the route in 3D, drawn in SVG.
// No map tiles or network needed, so it also works offline.
import { cumulativeKm } from "./geo";
import type { RouteGeo } from "./routes";

type V3 = [number, number, number];

const NS = "http://www.w3.org/2000/svg";
/** Height is exaggerated so a 600 m ghat reads as a climb at this scale. */
const EXAG = 6;

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** Gives each instance its own gradient and filter ids, so several views can share a page. */
let instances = 0;

export interface RideFrame {
  /** Metres above sea level at the rider. */
  altM: number;
  /** Gradient in the direction of travel, percent. */
  gradePct: number;
  inHighlight: boolean;
}

export interface Ride3D {
  render(alongKm: number, back: boolean, tripT: number, jump?: boolean): RideFrame;
}

export function createRide3D(
  svg: SVGSVGElement,
  geo: RouteGeo,
  kmOneWay: number,
  highlight?: { fromKm: number; toKm: number },
  /** Every frame depends only on the km passed in (no smoothing between frames). Used for video renders, which seek. */
  opts: { stateless?: boolean; /** Size of labels, lines and the rider; 1 for the web page, about 2.4 for 1080p video. */ scale?: number; /** Show best-stretch flags only within this many km of the camera. */ flagRange?: number; /** Rider hazard reports to pin on the road. */ hazards?: { km: number; label: string }[] } = {},
): Ride3D {
  svg.replaceChildren();
  const S = opts.scale ?? 1;
  const uid = `r3${++instances}`;
  const el = (parent: Element, tag: string, attrs: Record<string, string | number> = {}, text?: string) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, String(attrs[k]));
    if (text) n.textContent = text;
    parent.appendChild(n);
    return n as SVGElement;
  };

  // World in km: x east, y north, z up (exaggerated).
  const lat0 = geo.line[0][1];
  const lon0 = geo.line[0][0];
  const kx = 111.32 * Math.cos((lat0 * Math.PI) / 180);
  const ky = 110.57;
  const E = geo.elev;
  const minM = Math.min(...E.map((e) => e[1]));
  const elevM = (km: number) => {
    if (km <= E[0][0]) return E[0][1];
    for (let i = 1; i < E.length; i++) {
      if (E[i][0] >= km) {
        const f = (km - E[i - 1][0]) / (E[i][0] - E[i - 1][0] || 1);
        return E[i - 1][1] + f * (E[i][1] - E[i - 1][1]);
      }
    }
    return E[E.length - 1][1];
  };
  const zAt = (km: number) => ((elevM(km) - minM) / 1000) * EXAG;
  const cum = cumulativeKm(geo.line, kmOneWay);
  const P: V3[] = geo.line.map(([lon, lat], i) => [(lon - lon0) * kx, (lat - lat0) * ky, zAt(cum[i])]);
  const at = (km: number): V3 => {
    const k = Math.max(0, Math.min(kmOneWay, km));
    let i = 1;
    while (i < cum.length - 1 && cum[i] < k) i++;
    const f = (k - cum[i - 1]) / (cum[i] - cum[i - 1] || 1);
    return [P[i - 1][0] + f * (P[i][0] - P[i - 1][0]), P[i - 1][1] + f * (P[i][1] - P[i - 1][1]), zAt(k)];
  };
  const toWorld = ([lon, lat]: [number, number]): V3 => [(lon - lon0) * kx, (lat - lat0) * ky, 0];

  // Scene, back to front
  const defs = el(svg, "defs");
  const sky = el(defs, "linearGradient", { id: `${uid}sky`, x1: 0, y1: 0, x2: 0, y2: 1 });
  el(sky, "stop", { offset: "0%", "stop-color": "var(--sky-top)" });
  el(sky, "stop", { offset: "100%", "stop-color": "var(--sky-low)" });
  const fogG = el(defs, "linearGradient", { id: `${uid}fog`, x1: 0, y1: 0, x2: 0, y2: 1 });
  el(fogG, "stop", { offset: "0%", "stop-color": "var(--sky-low)", "stop-opacity": 1 });
  el(fogG, "stop", { offset: "100%", "stop-color": "var(--sky-low)", "stop-opacity": 0 });
  const blur = el(defs, "filter", { id: `${uid}glow`, x: "-50%", y: "-50%", width: "200%", height: "200%" });
  el(blur, "feGaussianBlur", { stdDeviation: 4 * S });

  const bg = el(svg, "rect", { x: 0, y: 0, fill: `url(#${uid}sky)` });
  const ground = el(svg, "rect", { x: 0, fill: "var(--ground)" });
  const grid = el(svg, "path", { fill: "none", stroke: "var(--grid)", "stroke-width": 1 });
  const water = (geo.water ?? []).map((w) => ({ pts: w.map(toWorld), node: el(svg, "path", { fill: "var(--water)", opacity: 0.85 }) }));
  const curtain = el(svg, "path", { fill: "var(--go)", opacity: 0.12 });
  const ahead = el(svg, "path", { fill: "none", stroke: "var(--road)", "stroke-width": 4 * S, "stroke-linecap": "round", "stroke-linejoin": "round" });
  const hlGlow = el(svg, "path", { fill: "none", stroke: "var(--hl)", "stroke-width": 14 * S, opacity: 0.35, filter: `url(#${uid}glow)` });
  const hlLine = el(svg, "path", { fill: "none", stroke: "var(--hl)", "stroke-width": 4 * S, "stroke-linecap": "round", "stroke-dasharray": `${2 * S} ${7 * S}` });
  const trailGlow = el(svg, "path", { fill: "none", stroke: "var(--go)", "stroke-width": 12 * S, opacity: 0.55, filter: `url(#${uid}glow)` });
  const trail = el(svg, "path", { fill: "none", stroke: "var(--go)", "stroke-width": 4.5 * S, "stroke-linecap": "round", "stroke-linejoin": "round" });
  const retGlow = el(svg, "path", { fill: "none", stroke: "var(--back)", "stroke-width": 12 * S, opacity: 0.55, filter: `url(#${uid}glow)` });
  const retTrail = el(svg, "path", { fill: "none", stroke: "var(--back)", "stroke-width": 4.5 * S, "stroke-linecap": "round", "stroke-linejoin": "round" });
  const fog = el(svg, "rect", { x: 0, y: 0, fill: `url(#${uid}fog)` });
  const pins = geo.places.map((p) => {
    const g = el(svg, "g");
    const stem = el(g, "line", { stroke: "var(--text)", "stroke-width": 1, opacity: 0.5 });
    el(g, "circle", { r: 4, fill: "var(--text)" });
    const label = el(g, "text", { y: -10, "text-anchor": "middle", fill: "var(--text)", "font-size": 13, "font-weight": 600, "paint-order": "stroke", stroke: "var(--sky-low)", "stroke-width": 4 }, p.name);
    const w = toWorld(p.at);
    let near = 0;
    for (let i = 1; i < P.length; i++) if (Math.hypot(P[i][0] - w[0], P[i][1] - w[1]) < Math.hypot(P[near][0] - w[0], P[near][1] - w[1])) near = i;
    return { g, stem, label, w, z: P[near][2] };
  });
  const flags = highlight
    ? ([
        [highlight.fromKm, "BEST STRETCH"],
        [highlight.toKm, "END"],
      ] as const)
        // Skip the END flag when the stretch runs to the turn-back point; the labels would overlap.
        .filter(([km, name]) => name !== "END" || kmOneWay - km > 3)
        .map(([km, name]) => {
        const g = el(svg, "g");
        el(g, "rect", { x: -5, y: -30, width: 3, height: 30, fill: "var(--hl)" });
        el(g, "path", { d: "M-2 -30 L18 -24 L-2 -18 Z", fill: "var(--hl)" });
        el(g, "text", { x: 22, y: -20, fill: "var(--hl)", "font-size": 12, "font-weight": 800, "letter-spacing": 1, "paint-order": "stroke", stroke: "var(--sky-low)", "stroke-width": 4 }, name);
        return { g, km };
      })
    : [];
  // Reports within 300 m share one pin, so their labels do not print over each other.
  const grouped: { km: number; label: string; extra: number }[] = [];
  for (const h of [...(opts.hazards ?? [])].sort((a, b) => a.km - b.km)) {
    const last = grouped[grouped.length - 1];
    if (last && h.km - last.km <= 0.3) last.extra++;
    else grouped.push({ km: h.km, label: h.label, extra: 0 });
  }
  const warns = grouped.map((h) => {
    const g = el(svg, "g");
    el(g, "path", { d: "M0 -26 L12 -4 L-12 -4 Z", fill: "var(--bad)", stroke: "var(--sky-low)", "stroke-width": 2 });
    el(g, "text", { y: -8, "text-anchor": "middle", fill: "#fff", "font-size": 13, "font-weight": 800 }, "!");
    el(g, "text", { x: 16, y: -10, fill: "var(--bad)", "font-size": 11, "font-weight": 700, "paint-order": "stroke", stroke: "var(--sky-low)", "stroke-width": 4 }, h.extra ? `${h.label} +${h.extra} more` : h.label);
    return { g, km: h.km };
  });
  const rider = el(svg, "g");
  const pulse = el(rider, "circle", { r: 16, fill: "var(--go)", opacity: 0.3 });
  const riderDot = el(rider, "circle", { r: 7, fill: "var(--go)", stroke: "#fff", "stroke-width": 2.5 });

  let heading: number | null = null;
  let dist = 5;
  let height = 2.4;

  function render(k: number, back: boolean, tripT: number, jump = false): RideFrame {
    const W = svg.clientWidth;
    const H = svg.clientHeight;
    const inHl = Boolean(highlight && k >= highlight.fromKm && k <= highlight.toKm);
    const sign = back ? -1 : 1;
    const here = at(k);
    // Stateless mode looks further ahead and behind instead of smoothing over frames.
    const span = opts.stateless ? 3 : 1.5;
    const a = at(k - span * sign);
    const b = at(k + span * sign);
    const target = Math.atan2(b[1] - a[1], b[0] - a[0]);
    // Pull in closer and lower on the best stretch.
    let closeness = inHl ? 1 : 0;
    if (opts.stateless) {
      if (highlight) {
        const edge = Math.min(k - highlight.fromKm + 1.5, highlight.toKm + 1.5 - k);
        closeness = Math.max(0, Math.min(1, edge / 1.5));
      }
      heading = target;
      dist = 5.5 - 2.3 * closeness;
      height = 2.6 - 1.1 * closeness;
    } else {
      heading = heading === null || jump ? target : heading + wrap(target - heading) * 0.06;
      dist = jump ? 5.5 - 2.3 * closeness : dist + (5.5 - 2.3 * closeness - dist) * 0.04;
      height = jump ? 2.6 - 1.1 * closeness : height + (2.6 - 1.1 * closeness - height) * 0.04;
    }
    const dir: V3 = [Math.cos(heading), Math.sin(heading), 0];
    const cam: V3 = [here[0] - dir[0] * dist, here[1] - dir[1] * dist, here[2] + height];
    const look: V3 = [here[0] + dir[0] * 1.2, here[1] + dir[1] * 1.2, here[2] - 0.2];
    const f = norm(sub(look, cam));
    const r = norm(cross(f, [0, 0, 1]));
    const u = cross(r, f);
    const F = Math.max(W, H) * 0.75;
    const proj = (q: V3): [number, number, number] | null => {
      const v = sub(q, cam);
      const z = dot(v, f);
      if (z < 0.15) return null;
      return [W / 2 + (dot(v, r) / z) * F, H * 0.42 - (dot(v, u) / z) * F, z];
    };
    const horizonY = H * 0.42 - (dot(dir, u) / dot(dir, f)) * F;

    for (const n of [bg, fog]) {
      n.setAttribute("width", String(W));
    }
    bg.setAttribute("height", String(H));
    ground.setAttribute("y", String(horizonY));
    ground.setAttribute("width", String(W));
    ground.setAttribute("height", String(Math.max(0, H - horizonY)));
    fog.setAttribute("y", String(horizonY - 2));
    fog.setAttribute("height", String(H * 0.28));

    // Path builder that breaks the line where it goes behind the camera.
    const pathOf = (pts: V3[]) => {
      let s = "";
      let pen = false;
      for (const q of pts) {
        const p = proj(q);
        if (!p || p[2] > 35) {
          pen = false;
          continue;
        }
        s += (pen ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1);
        pen = true;
      }
      return s;
    };
    const slice = (k0: number, k1: number) => {
      const lo = Math.min(k0, k1);
      const hi = Math.max(k0, k1);
      const out: V3[] = [at(lo)];
      for (let i = 0; i < P.length; i++) if (cum[i] > lo && cum[i] < hi) out.push(P[i]);
      out.push(at(hi));
      return out;
    };

    // Moving ground grid, 1 km squares around the rider.
    let g = "";
    const gx = Math.round(here[0]);
    const gy = Math.round(here[1]);
    for (let i = -14; i <= 14; i++) {
      const lineX: V3[] = [];
      const lineY: V3[] = [];
      for (let j = -14; j <= 14; j += 2) {
        lineX.push([gx + i, gy + j, 0]);
        lineY.push([gx + j, gy + i, 0]);
      }
      g += pathOf(lineX) + pathOf(lineY);
    }
    grid.setAttribute("d", g);
    for (const w of water) {
      const wd = pathOf(w.pts);
      w.node.setAttribute("d", wd ? wd + "Z" : "");
    }

    // Elevation curtain: a wall under the road, like a 3D elevation profile.
    let c = "";
    for (let i = 0; i < P.length - 1; i++) {
      const p0 = proj(P[i]);
      const p1 = proj(P[i + 1]);
      const g0 = proj([P[i][0], P[i][1], 0]);
      const g1 = proj([P[i + 1][0], P[i + 1][1], 0]);
      if (!p0 || !p1 || !g0 || !g1 || p0[2] > 30) continue;
      c += `M${p0[0].toFixed(1)} ${p0[1].toFixed(1)}L${p1[0].toFixed(1)} ${p1[1].toFixed(1)}L${g1[0].toFixed(1)} ${g1[1].toFixed(1)}L${g0[0].toFixed(1)} ${g0[1].toFixed(1)}Z`;
    }
    curtain.setAttribute("d", c);
    ahead.setAttribute("d", pathOf(P));
    // Outbound draws in orange; coming home, the return run draws over it in teal.
    const trailD = pathOf(back ? P : slice(0, k));
    trail.setAttribute("d", trailD);
    trailGlow.setAttribute("d", trailD);
    const retD = back ? pathOf(slice(k, kmOneWay)) : "";
    retTrail.setAttribute("d", retD);
    retGlow.setAttribute("d", retD);
    if (highlight) {
      const hd = pathOf(slice(highlight.fromKm, highlight.toKm));
      hlGlow.setAttribute("d", hd);
      hlLine.setAttribute("d", hd);
      hlGlow.setAttribute("opacity", inHl ? "0.7" : "0.35");
    }

    for (const p of pins) {
      const top = proj([p.w[0], p.w[1], p.z + 0.6]);
      const base = proj(p.w);
      if (!top || !base || top[2] > 28) {
        p.g.setAttribute("visibility", "hidden");
        continue;
      }
      p.g.setAttribute("visibility", "visible");
      p.g.setAttribute("transform", `translate(${top[0].toFixed(1)} ${top[1].toFixed(1)}) scale(${S})`);
      p.stem.setAttribute("x2", ((base[0] - top[0]) / S).toFixed(1));
      p.stem.setAttribute("y2", ((base[1] - top[1]) / S).toFixed(1));
      p.g.setAttribute("opacity", String(Math.max(0.2, 1 - top[2] / 28)));
    }
    for (const fl of flags) {
      const q = proj(at(fl.km));
      if (!q || q[2] > (opts.flagRange ?? 16)) fl.g.setAttribute("visibility", "hidden");
      else {
        fl.g.setAttribute("visibility", "visible");
        fl.g.setAttribute("transform", `translate(${q[0].toFixed(1)} ${q[1].toFixed(1)}) scale(${S})`);
      }
    }
    for (const w of warns) {
      const q = proj(at(w.km));
      if (!q || q[2] > 12) w.g.setAttribute("visibility", "hidden");
      else {
        w.g.setAttribute("visibility", "visible");
        w.g.setAttribute("transform", `translate(${q[0].toFixed(1)} ${q[1].toFixed(1)}) scale(${S})`);
      }
    }
    const rp = proj(here);
    if (rp) rider.setAttribute("transform", `translate(${rp[0].toFixed(1)} ${rp[1].toFixed(1)}) scale(${S})`);
    riderDot.setAttribute("fill", back ? "var(--back)" : "var(--go)");
    pulse.setAttribute("fill", back ? "var(--back)" : "var(--go)");
    pulse.setAttribute("r", String(12 + 6 * Math.abs(Math.sin(tripT * 400))));

    const ahead250 = elevM(k + 0.25 * sign);
    const behind250 = elevM(k - 0.25 * sign);
    return { altM: Math.round(elevM(k)), gradePct: ((ahead250 - behind250) / 500) * 100, inHighlight: inHl };
  }

  return { render };
}
