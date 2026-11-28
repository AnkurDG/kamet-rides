"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { cumulativeKm, pointAtKm, snapToLine, type LonLat } from "@/lib/geo";
import { createRide3D } from "@/lib/ride3d";
import type { RoadBook, RouteGeo } from "@/lib/routes";

interface Props {
  geo: RouteGeo;
  kmOneWay: number;
  /** The short stretch to ride and film, drawn as a glowing band. */
  highlight?: { fromKm: number; toKm: number; name: string };
  /** "hero" loops on its own with no controls. */
  variant?: "full" | "hero";
  /** Members only: turns on the GPS panel. */
  gps?: Pick<RoadBook, "villages" | "pois">;
  /** Approved rider reports, shown on both maps and warned about by GPS. */
  hazards?: { km: number; label: string }[];
}

const NS = "http://www.w3.org/2000/svg";
const DURATION = 40000;
/** Playback speed on the best stretch, so it plays like a slow-motion reveal. */
const SLOWMO = 0.35;

/** Same content gives the same object, so a server refresh does not rebuild the map. */
function useStable<T>(value: T): T {
  const key = JSON.stringify(value) ?? "";
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => value, [key]);
}

export default function RouteMap(props: Props) {
  const { kmOneWay, variant = "full" } = props;
  const geo = useStable(props.geo);
  const highlight = useStable(props.highlight);
  const gps = useStable(props.gps);
  const hazards = useStable(props.hazards ?? []);
  // GPS lives outside the drawing effect: redrawing the map must never switch it off.
  const [gpsOn, setGpsOn] = useState(false);
  const [awake, setAwake] = useState(true);
  const watchRef = useRef<number | null>(null);
  const fixRef = useRef<GeolocationPosition | null>(null);
  const lockRef = useRef<{ release(): Promise<void> } | null>(null);
  const viewApi = useRef<{ fix(p: GeolocationPosition): void; started(): void; stopped(): void } | null>(null);
  const mapRef = useRef<SVGSVGElement>(null);
  const elevRef = useRef<SVGSVGElement>(null);
  const playRef = useRef<HTMLButtonElement>(null);
  const viewRef = useRef<HTMLButtonElement>(null);
  const seekRef = useRef<HTMLInputElement>(null);
  const statusRef = useRef<HTMLSpanElement>(null);
  const dirRef = useRef<HTMLSelectElement>(null);
  const gpsOutRef = useRef<HTMLDivElement>(null);
  const rideRef = useRef<SVGSVGElement>(null);
  const modeRef = useRef<HTMLButtonElement>(null);
  const hudRef = useRef<HTMLDivElement>(null);
  const hudKmRef = useRef<HTMLElement>(null);
  const hudAltRef = useRef<HTMLElement>(null);
  const hudGradeRef = useRef<HTMLElement>(null);
  const bannerRef = useRef<HTMLDivElement>(null);
  const hero = variant === "hero";

  useEffect(() => {
    const map = mapRef.current!;
    const rideSvg = rideRef.current!;
    map.replaceChildren();
    const ride = createRide3D(rideSvg, geo, kmOneWay, highlight, { hazards });
    let mode: "3d" | "2d" = "3d";
    let jump = true;
    const el = (parent: Element, tag: string, attrs: Record<string, string | number>, text?: string) => {
      const n = document.createElementNS(NS, tag);
      for (const k in attrs) n.setAttribute(k, String(attrs[k]));
      if (text) n.textContent = text;
      parent.appendChild(n);
      return n as SVGGraphicsElement;
    };

    const K = Math.cos((geo.line[0][1] * Math.PI) / 180);
    const S = 3000;
    const xy = ([lon, lat]: LonLat): [number, number] => [lon * K * S, -lat * S];
    const pts = geo.line.map(xy);
    const d = (a: [number, number][]) => "M" + a.map((p) => p[0].toFixed(1) + " " + p[1].toFixed(1)).join("L");
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    const box = { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };

    for (const w of geo.water ?? []) el(map, "path", { d: d(w.map(xy)) + "Z", fill: "var(--water)" });
    const stroke = (color: string) =>
      el(map, "path", { d: d(pts), fill: "none", stroke: color, "stroke-linecap": "round", "stroke-linejoin": "round" }) as SVGPathElement;
    const base = stroke("var(--line)");
    const cum = cumulativeKm(geo.line, kmOneWay);
    let glow: SVGGraphicsElement | null = null;
    const flags: { g: SVGGraphicsElement; p: [number, number] }[] = [];
    if (highlight) {
      const seg = pts.filter((_, i) => cum[i] >= highlight.fromKm && cum[i] <= highlight.toKm);
      if (seg.length > 1) {
        glow = el(map, "path", {
          d: d(seg),
          fill: "none",
          stroke: "var(--hl)",
          opacity: 0.45,
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
        });
        for (const [p, name] of [
          [seg[0], "Best stretch starts"],
          [seg[seg.length - 1], kmOneWay - highlight.toKm > 3 ? "ends" : ""],
        ] as const) {
          const g = el(map, "g", {});
          el(g, "rect", { x: -7, y: -7, width: 14, height: 14, rx: 3, fill: "var(--hl)", stroke: "var(--card)", "stroke-width": 2 });
          el(g, "text", { x: 12, y: 4, fill: "var(--hl)", "font-size": 12, "font-weight": 600, "paint-order": "stroke", stroke: "var(--card)", "stroke-width": 4 }, name);
          flags.push({ g, p });
        }
      }
    }
    const out = stroke("var(--go)");
    const ret = stroke("var(--back)");
    const len = out.getTotalLength();

    const labels = geo.places.map(({ name, at, anchor, dy }) => {
      const g = el(map, "g", {});
      el(g, "circle", { r: 5, fill: "var(--text)" });
      el(g, "text", { y: dy, "text-anchor": anchor, fill: "var(--text)", "font-size": 13, "paint-order": "stroke", stroke: "var(--card)", "stroke-width": 4 }, name);
      return { g, p: xy(at) };
    });
    const warns = hazards.map((h) => {
      const g = el(map, "g", {});
      el(g, "path", { d: "M0 -11 L10 7 L-10 7 Z", fill: "var(--bad)", stroke: "var(--card)", "stroke-width": 2 });
      el(g, "text", { y: 5, "text-anchor": "middle", fill: "#fff", "font-size": 11, "font-weight": 800 }, "!");
      return { g, p: xy(pointAtKm(geo.line, cum, h.km)) };
    });
    const rider = el(map, "g", {});
    el(rider, "circle", { r: 13, fill: "var(--text)", opacity: 0.25 });
    const dot = el(rider, "circle", { r: 7, stroke: "var(--text)", "stroke-width": 2 });
    const you = el(map, "g", { visibility: "hidden" });
    el(you, "circle", { r: 16, fill: "var(--you)", opacity: 0.25 });
    el(you, "circle", { r: 8, fill: "var(--you)", stroke: "#fff", "stroke-width": 3 });

    // Elevation profile
    const E = geo.elev;
    const lo = Math.min(...E.map((e) => e[1]));
    const hi = Math.max(...E.map((e) => e[1]));
    const far = E[E.length - 1][0];
    let cursor: SVGGraphicsElement | null = null;
    if (elevRef.current) {
      const elev = elevRef.current;
      elev.replaceChildren();
      if (highlight) {
        const x0 = (highlight.fromKm / far) * 1000;
        el(elev, "rect", { x: x0, y: 0, width: ((highlight.toKm - highlight.fromKm) / far) * 1000, height: 100, fill: "var(--hl)", opacity: 0.15 });
      }
      const prof = E.map(([k, h]) => [(k / far) * 1000, 92 - ((h - lo) / (hi - lo || 1)) * 80] as [number, number]);
      el(elev, "path", { d: d(prof) + "L1000 100L0 100Z", fill: "var(--go)", opacity: 0.18 });
      el(elev, "path", { d: d(prof), fill: "none", stroke: "var(--go)", "stroke-width": 2, "vector-effect": "non-scaling-stroke" });
      cursor = el(elev, "line", { y1: 0, y2: 100, stroke: "var(--text)", "stroke-width": 2, "vector-effect": "non-scaling-stroke" });
    }

    let t = 0;
    let playing = false;
    let last: number | null = null;
    let raf = 0;
    let follow = !hero && innerWidth < 600;
    let youAt: [number, number] | null = null;

    function draw() {
      const back = t > 0.5;
      const leg = back ? (1 - t) * 2 : t * 2;
      map.style.display = mode === "2d" ? "block" : "none";
      rideSvg.style.display = mode === "3d" ? "block" : "none";
      hudRef.current?.toggleAttribute("hidden", mode !== "3d");
      if (modeRef.current) modeRef.current.textContent = mode === "3d" ? "2D map" : "3D ride";
      if (viewRef.current) viewRef.current.hidden = mode === "3d";
      if (statusRef.current) statusRef.current.textContent = `${back ? "Returning" : "Outbound"} · ${Math.round(t * 2 * kmOneWay)} km`;
      if (seekRef.current) seekRef.current.value = String(Math.round(t * 1000));
      if (mode === "3d") {
        if (!rideSvg.clientWidth) return;
        const f = ride.render(leg * kmOneWay, back, t, jump);
        jump = false;
        if (hudKmRef.current) hudKmRef.current.textContent = String(Math.round(t * 2 * kmOneWay));
        if (hudAltRef.current) hudAltRef.current.textContent = String(f.altM);
        if (hudGradeRef.current) hudGradeRef.current.textContent = `${f.gradePct >= 0 ? "+" : ""}${f.gradePct.toFixed(1)}`;
        bannerRef.current?.classList.toggle("on", f.inHighlight);
        cursorAt(leg);
        return;
      }
      const w = map.clientWidth;
      const h = map.clientHeight;
      if (!w || !h) return;
      const here = out.getPointAtLength(leg * len);
      const center = youAt ?? [here.x, here.y];
      let scale: number, cx: number, cy: number;
      if (follow) {
        scale = w / 380;
        [cx, cy] = center;
      } else {
        scale = Math.min((w - 90) / (box.x1 - box.x0), (h - 90) / (box.y1 - box.y0));
        cx = (box.x0 + box.x1) / 2;
        cy = (box.y0 + box.y1) / 2;
      }
      map.setAttribute("viewBox", `${cx - w / scale / 2} ${cy - h / scale / 2} ${w / scale} ${h / scale}`);
      const px = 1 / scale;
      base.setAttribute("stroke-width", String(7 * px));
      glow?.setAttribute("stroke-width", String(18 * px));
      flags.forEach(({ g, p }) => g.setAttribute("transform", `translate(${p[0]} ${p[1]}) scale(${px})`));
      out.setAttribute("stroke-width", String(5 * px));
      ret.setAttribute("stroke-width", String(5 * px));
      out.setAttribute("stroke-dasharray", `${(back ? 1 : leg) * len} ${len}`);
      out.style.opacity = t === 0 ? "0" : "1";
      ret.setAttribute("stroke-dasharray", back ? `0 ${leg * len} ${(1 - leg) * len} ${len}` : `0 ${len}`);
      ret.style.opacity = back ? "1" : "0";
      labels.forEach(({ g, p }) => g.setAttribute("transform", `translate(${p[0]} ${p[1]}) scale(${px})`));
      warns.forEach(({ g, p }) => g.setAttribute("transform", `translate(${p[0]} ${p[1]}) scale(${px})`));
      rider.setAttribute("transform", `translate(${here.x} ${here.y}) scale(${px})`);
      dot.setAttribute("fill", back ? "var(--back)" : "var(--go)");
      if (youAt) you.setAttribute("transform", `translate(${youAt[0]} ${youAt[1]}) scale(${px})`);
      cursorAt(leg);
      if (viewRef.current) viewRef.current.textContent = follow ? "Full route" : youAt ? "Follow me" : "Follow rider";
    }
    function cursorAt(leg: number) {
      cursor?.setAttribute("x1", String(leg * 1000));
      cursor?.setAttribute("x2", String(leg * 1000));
    }
    function setPlaying(v: boolean) {
      playing = v;
      last = null;
      if (playRef.current) playRef.current.textContent = v ? "Pause" : t >= 1 ? "Replay" : "Play";
      cancelAnimationFrame(raf);
      if (v) raf = requestAnimationFrame(tick);
    }
    function tick(now: number) {
      if (!playing) return;
      const k = (t > 0.5 ? (1 - t) * 2 : t * 2) * kmOneWay;
      const slow = highlight && k >= highlight.fromKm && k <= highlight.toKm ? SLOWMO : 1;
      if (last !== null) t = Math.min(1, t + ((now - last) / DURATION) * slow);
      last = now;
      draw();
      if (t >= 1) {
        if (hero) {
          t = 0;
          jump = true;
          raf = requestAnimationFrame(tick);
        } else setPlaying(false);
      } else raf = requestAnimationFrame(tick);
    }

    if (playRef.current) playRef.current.onclick = () => {
      if (!playing && t >= 1) {
        t = 0;
        jump = true;
      }
      setPlaying(!playing);
    };
    if (modeRef.current) modeRef.current.onclick = () => {
      mode = mode === "3d" ? "2d" : "3d";
      jump = true;
      draw();
    };
    if (viewRef.current) viewRef.current.onclick = () => {
      follow = !follow;
      draw();
    };
    if (seekRef.current) seekRef.current.oninput = (e) => {
      setPlaying(false);
      t = Number((e.target as HTMLInputElement).value) / 1000;
      jump = true;
      draw();
    };

    // GPS: works without mobile data, as long as the phone can see the sky.
    const gpsOut = gpsOutRef.current;
    const say = (html: string) => {
      if (gpsOut) gpsOut.innerHTML = html;
    };
    const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
    const kmText = (k: number) => (k < 1 ? `${Math.round(k * 1000)} m` : `${k.toFixed(1)} km`);
    function onFix(pos: GeolocationPosition) {
      const p: LonLat = [pos.coords.longitude, pos.coords.latitude];
      youAt = xy(p);
      you.setAttribute("visibility", "visible");
      const snap = snapToLine(p, geo.line, cum);
      const outbound = (dirRef.current?.value ?? "out") === "out";
      const ahead = <T extends { km: number }>(list: T[]) =>
        outbound ? list.find((v) => v.km > snap.alongKm + 0.1) : [...list].reverse().find((v) => v.km < snap.alongKm - 0.1);
      const lines: string[] = [];
      if (snap.offKm > 0.4) lines.push(`<b>You are ${kmText(snap.offKm)} off this route.</b>`);
      else {
        lines.push(`<b>${snap.alongKm.toFixed(1)} km</b> from ${esc(geo.places[0]?.name ?? "the start")} on this route`);
        if (highlight) {
          const k = snap.alongKm;
          const start = outbound ? highlight.fromKm : highlight.toKm;
          const toStart = outbound ? start - k : k - start;
          const inside = k >= highlight.fromKm && k <= highlight.toKm;
          if (inside) lines.push(`<b class="hl">On the best stretch.</b> ${kmText(outbound ? highlight.toKm - k : k - highlight.fromKm)} left. Enjoy it.`);
          else if (toStart > 0 && toStart <= 5)
            lines.push(`<b class="hl">Best stretch in ${kmText(toStart)}.</b> Stop somewhere safe and start your camera now.`);
          else if (toStart > 5) lines.push(`Best stretch (${esc(highlight.name)}) in ${kmText(toStart)}`);
        }
        const hz = ahead(hazards);
        if (hz && Math.abs(hz.km - snap.alongKm) <= 3) lines.push(`<b class="warn-t">⚠ Reported ahead: ${esc(hz.label)} in ${kmText(Math.abs(hz.km - snap.alongKm))}</b>`);
        const v = gps ? ahead(gps.villages) : undefined;
        if (v) lines.push(`Next village: <b>${esc(v.name)}</b> in ${kmText(Math.abs(v.km - snap.alongKm))}`);
        else lines.push(outbound ? "No more villages listed ahead. Turn-back point is near." : "Almost back at the start.");
        const f = gps ? ahead(gps.pois.filter((x) => x.kind === "fuel")) : undefined;
        if (f) lines.push(`Next fuel: ${esc(f.name)} in ${kmText(Math.abs(f.km - snap.alongKm))}`);
        else lines.push(gps?.pois.some((x) => x.kind === "fuel") ? "No fuel pump listed ahead in this direction." : "Fuel stops not listed yet.");
      }
      lines.push(`<span class="dim">GPS accuracy about ${Math.round(pos.coords.accuracy)} m</span>`);
      say(lines.join("<br>"));
      draw();
    }
    // GPS uses the flat map: it is clearer for finding yourself.
    function showGpsView() {
      setPlaying(false);
      mode = "2d";
      follow = true;
    }
    viewApi.current = {
      fix: onFix,
      started() {
        say("Finding you…");
        showGpsView();
        draw();
      },
      stopped() {
        youAt = null;
        you.setAttribute("visibility", "hidden");
        follow = innerWidth < 600;
        draw();
      },
    };

    const ro = new ResizeObserver(() => draw());
    ro.observe(map);
    ro.observe(rideSvg);
    draw();
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) setPlaying(true);
    else if (hero) {
      t = 0.5;
      draw();
    }
    // The map was redrawn while GPS was running: put the rider back on it.
    if (watchRef.current !== null) {
      showGpsView();
      if (fixRef.current) onFix(fixRef.current);
      else draw();
    }
    return () => {
      viewApi.current = null;
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [geo, kmOneWay, highlight, hero, gps, hazards]);

  const say = (text: string) => {
    if (gpsOutRef.current) gpsOutRef.current.textContent = text;
  };

  /** Keeps the screen on while GPS runs. Browsers drop the lock when the page is hidden, so it is asked again. */
  async function keepAwake() {
    try {
      const lock = await (navigator as Navigator & { wakeLock?: { request(t: "screen"): Promise<{ release(): Promise<void> }> } }).wakeLock?.request("screen");
      if (!lock) return setAwake(false);
      // GPS may have been stopped while the request was in flight.
      if (watchRef.current === null) return void lock.release().catch(() => {});
      lockRef.current?.release().catch(() => {});
      lockRef.current = lock;
      setAwake(true);
    } catch {
      setAwake(false);
    }
  }

  function endWatch() {
    if (watchRef.current !== null) navigator.geolocation.clearWatch(watchRef.current);
    watchRef.current = null;
    fixRef.current = null;
    lockRef.current?.release().catch(() => {});
    lockRef.current = null;
  }

  function stopGps(message = "GPS is off.") {
    endWatch();
    setGpsOn(false);
    viewApi.current?.stopped();
    say(message);
  }

  function toggleGps() {
    if (watchRef.current !== null) return stopGps();
    if (!("geolocation" in navigator)) return say("This phone or browser has no GPS access.");
    watchRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        fixRef.current = pos;
        viewApi.current?.fix(pos);
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) stopGps("Location permission is off. Allow it for this site in your phone settings.");
        else say("Waiting for a GPS fix. Move to open sky if it takes long.");
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 30000 },
    );
    setGpsOn(true);
    viewApi.current?.started();
    keepAwake();
  }

  useEffect(() => {
    const visible = () => {
      if (document.visibilityState === "visible" && watchRef.current !== null) keepAwake();
    };
    document.addEventListener("visibilitychange", visible);
    return () => {
      document.removeEventListener("visibilitychange", visible);
      endWatch();
    };
    // keepAwake and endWatch only touch refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className={hero ? "map-hero" : "card map"}>
      <div className="stage">
        <svg ref={rideRef} className="map-svg ride" role="img" aria-label="3D ride animation of the route" />
        <svg ref={mapRef} className="map-svg" role="img" aria-label="Map of the route" style={{ display: "none" }} />
        <div ref={hudRef} className="hud" aria-hidden="true">
          <div>
            <b ref={hudKmRef}>0</b>
            <span>km</span>
          </div>
          <div>
            <b ref={hudAltRef}>0</b>
            <span>m alt</span>
          </div>
          <div>
            <b ref={hudGradeRef}>0.0</b>
            <span>% grade</span>
          </div>
        </div>
        {highlight && (
          <div ref={bannerRef} className="banner" aria-hidden="true">
            <span>Best stretch</span>
            {highlight.name}
          </div>
        )}
      </div>
      {!hero && (
        <>
          <div className="bar">
            <button ref={playRef} className="btn main">Play</button>
            <button ref={modeRef} className="btn">2D map</button>
            <button ref={viewRef} className="btn" hidden>Follow rider</button>
            <input ref={seekRef} type="range" min={0} max={1000} defaultValue={0} aria-label="Ride progress" />
            <span ref={statusRef} className="dim status" />
          </div>
          {gps && (
            <div className="gps">
              <div className="bar">
                <button className="btn main" onClick={toggleGps}>
                  {gpsOn ? "Stop GPS" : "Start GPS"}
                </button>
                <label className="dim">
                  Heading{" "}
                  <select ref={dirRef} defaultValue="out">
                    <option value="out">outbound</option>
                    <option value="back">return</option>
                  </select>
                </label>
              </div>
              <div ref={gpsOutRef} className="gps-out" role="status">
                GPS works without mobile data. Start it when you ride.
              </div>
              <p className="dim small" style={{ padding: "0 14px 12px" }}>
                {gpsOn && !awake ? "GPS needs the screen on. This phone will not hold it awake, so keep it from locking." : "GPS needs the screen on. It stays awake while GPS runs."}
              </p>
            </div>
          )}
          <div className="elev-wrap">
            <span className="dim">Elevation, outbound</span>
            <svg ref={elevRef} className="elev" preserveAspectRatio="none" viewBox="0 0 1000 100" aria-label="Elevation profile" />
          </div>
        </>
      )}
    </div>
  );
}
