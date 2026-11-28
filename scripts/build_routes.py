"""Builds data/routes/<out>.json for every route in scripts/routes.config.json.

Usage (from the project folder):
    python -I scripts/build_routes.py                 # all routes, using cached map data
    python -I scripts/build_routes.py lavasa          # one route
    python -I scripts/build_routes.py --refresh lavasa  # re-download that route's map data

Sources: OSRM (road line, turns), Open-Meteo (elevation), Nominatim / OpenStreetMap
(village names, lake outlines), and the research JSON named in the config.
Downloads are cached in scripts/.cache, so rebuilding is fast and offline.
Public services ask for light use: requests are spaced out, keep it that way.
"""

import json
import math
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / "scripts" / ".cache"
OUT = ROOT / "data" / "routes"
UA = "ride-routes-builder/0.1"
sys.stdout.reconfigure(encoding="utf-8")
sys.setrecursionlimit(50000)


# ---------- helpers ----------

def get(url, tries=4):
    for i in range(tries):
        try:
            return json.loads(subprocess.check_output(["curl", "-s", "-m", "60", "-A", UA, url]))
        except Exception:
            time.sleep(5 * (i + 1))
    raise RuntimeError("download failed: " + url[:90])


def load(path, default=None):
    return json.loads(path.read_text(encoding="utf-8")) if path.exists() else default


def save(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")


def hav(a, b):
    return 6371 * 2 * math.asin(math.sqrt(
        math.sin(math.radians(b[1] - a[1]) / 2) ** 2
        + math.cos(math.radians(a[1])) * math.cos(math.radians(b[1])) * math.sin(math.radians(b[0] - a[0]) / 2) ** 2))


def bearing(a, b):
    y = math.sin(math.radians(b[0] - a[0])) * math.cos(math.radians(b[1]))
    x = (math.cos(math.radians(a[1])) * math.sin(math.radians(b[1]))
         - math.sin(math.radians(a[1])) * math.cos(math.radians(b[1])) * math.cos(math.radians(b[0] - a[0])))
    return math.degrees(math.atan2(y, x))


def rdp(p, e):
    """Douglas-Peucker line simplification."""
    if len(p) < 3:
        return p
    (x1, y1), (x2, y2) = p[0], p[-1]
    dx, dy = x2 - x1, y2 - y1
    L = math.hypot(dx, dy)
    m, mi = 0, 0
    for i in range(1, len(p) - 1):
        x, y = p[i]
        v = abs(dy * x - dx * y + x2 * y1 - y2 * x1) / L if L else math.hypot(x - x1, y - y1)
        if v > m:
            m, mi = v, i
    return rdp(p[: mi + 1], e)[:-1] + rdp(p[mi:], e) if m > e else [p[0], p[-1]]


class Line:
    """A route line with km along it."""

    def __init__(self, coords, total_km):
        self.c = coords
        cum = [0.0]
        for i in range(1, len(coords)):
            cum.append(cum[-1] + hav(coords[i - 1], coords[i]))
        s = total_km / cum[-1]
        self.cum = [x * s for x in cum]
        self.scale = s

    def index_at(self, k):
        j = 0
        while j < len(self.c) - 1 and self.cum[j] < k:
            j += 1
        return j

    def snap(self, p):
        """(km off the line, km along it) for a point."""
        kx, ky = 111.32 * math.cos(math.radians(p[1])), 110.57
        best = (1e9, 0.0)
        c, cum = self.c, self.cum
        for i in range(len(c) - 1):
            ax, ay = (c[i][0] - p[0]) * kx, (c[i][1] - p[1]) * ky
            bx, by = (c[i + 1][0] - p[0]) * kx, (c[i + 1][1] - p[1]) * ky
            dx, dy = bx - ax, by - ay
            L = dx * dx + dy * dy
            t = max(0, min(1, -(ax * dx + ay * dy) / L)) if L else 0
            off = math.hypot(ax + t * dx, ay + t * dy)
            if off < best[0]:
                best = (off, cum[i] + t * (cum[i + 1] - cum[i]))
        return best


# ---------- step 1: download (cached) ----------

def fetch(cfg, start, refresh):
    key = cfg["out"]
    files = {n: CACHE / f"{key}.{n}.json" for n in ("osrm", "elev", "rev")}
    if refresh:
        for f in files.values():
            f.unlink(missing_ok=True)
    pts = ";".join(f"{lon},{lat}" for lon, lat in [start] + cfg["via"] + [cfg["end"]])
    if not files["osrm"].exists():
        save(files["osrm"], get(f"https://router.project-osrm.org/route/v1/driving/{pts}?overview=full&geometries=geojson&steps=true"))
    route = load(files["osrm"])["routes"][0]
    km = round(route["distance"] / 1000, 1)
    line = Line(route["geometry"]["coordinates"], km)

    if not files["elev"].exists():
        ks = [min(km, i * 0.5) for i in range(int(km / 0.5) + 2)]
        idx = [line.index_at(k) for k in ks]
        el = []
        for s in range(0, len(idx), 100):
            ch = idx[s : s + 100]
            el += get("https://api.open-meteo.com/v1/elevation?latitude=" + ",".join("%.5f" % line.c[i][1] for i in ch)
                      + "&longitude=" + ",".join("%.5f" % line.c[i][0] for i in ch))["elevation"]
            time.sleep(1)
        save(files["elev"], {"ks": ks, "el": el})

    rev = load(files["rev"], [])
    done = {x["km"] for x in rev}
    k = 0.0
    while k <= km:
        kk = round(k, 1)
        if kk not in done:
            lon, lat = line.c[line.index_at(k)]
            try:
                x = get(f"https://nominatim.openstreetmap.org/reverse?lat={lat:.5f}&lon={lon:.5f}&format=json&zoom=16&addressdetails=1&accept-language=en", 2)
                rev.append({"km": kk, "address": x.get("address", {})})
                save(files["rev"], rev)
            except RuntimeError:
                pass
            time.sleep(1.2)  # Nominatim allows 1 request per second
        k += 2.0
    return route, km, line


def avoid_text(R):
    """What to avoid, plus whether the road was open at the latest source."""
    parts = []
    if R.get("avoid"):
        parts.append(R["avoid"].rstrip("."))
    st = R.get("openStatus") or {}
    if st.get("source"):
        when = f" ({st['asOf']})" if st.get("asOf") else ""
        parts.append(f"Latest status{when}: {st['source'].rstrip('.')}")
    return ". ".join(parts) + "." if parts else "Not confirmed yet. Check local news before riding."


def lakes(names):
    polys = {}
    for n in names:
        f = CACHE / f"lake-{n}.json"
        if not f.exists():
            q = n.replace(" ", "+")
            try:
                d = get(f"https://nominatim.openstreetmap.org/search?q={q}&format=json&limit=3&countrycodes=in&polygon_geojson=1&polygon_threshold=0.002", 2)
            except RuntimeError:
                d = []
            save(f, d)
            time.sleep(1.3)
        for x in load(f, []):
            g = x.get("geojson", {})
            if g.get("type") == "Polygon":
                polys[n] = g["coordinates"][0]
                break
            if g.get("type") == "MultiPolygon":
                polys[n] = max((p[0] for p in g["coordinates"]), key=len)
                break
    return polys


# ---------- step 2: assemble ----------

def assemble(cfg, start, research, polys, route, KM, line):
    R = next(x for x in research if x["rank"] == cfg["rank"])
    R = {**{"fuel": [], "food": [], "hazards": [], "filming": [], "rules": [], "gaps": [], "sources": []}, **R}
    full, cum = line.c, line.cum
    E = load(CACHE / f"{cfg['out']}.elev.json")
    ks, el = E["ks"], E["el"]

    # Best stretch: 10-15 km with the most bends and climbing, inside the researched range.
    turn_at, prev = [], None
    for i in range(1, len(full)):
        if cum[i] - cum[i - 1] < 0.015:
            continue
        b = bearing(full[i - 1], full[i])
        if prev is not None:
            d = abs((b - prev + 180) % 360 - 180)
            if d < 170:
                turn_at.append((cum[i], d))
        prev = b

    def score(a, b):
        bends = sum(d for k, d in turn_at if a <= k < b)
        climb = sum(abs(el[i + 1] - el[i]) for i in range(len(ks) - 1) if a <= ks[i] < b)
        return bends / 100 + climb / 50, bends, climb

    rng = cfg["highlightRange"]
    off_a, ra = line.snap(rng[0])
    rb = KM if rng[1] is None else line.snap(rng[1])[1]
    ra, rb = min(ra, rb), max(ra, rb)
    if 10 <= rb - ra <= 15:
        hf, ht, method = ra, rb, "researched range"
    elif rb - ra < 10:
        # The researched stretch is shorter than 10 km: widen it evenly, keeping inside the route.
        grow = (10.4 - (rb - ra)) / 2
        hf, ht = max(0.0, ra - grow), min(KM, rb + grow)
        if ht - hf < 10.4:
            hf, ht = (0.0, 10.4) if hf <= 0 else (KM - 10.4, KM)
        method = "researched range, widened to 10 km"
    else:
        lo, hi = (ra, rb) if rb - ra > 16 else (15.0, KM)
        best = None
        for L in (10, 12, 15):
            a = lo
            while a + L <= hi:
                s = score(a, a + L)[0] / L * (1 + 0.03 * (L - 10))
                if not best or s > best[0]:
                    best = (s, a, a + L)
                a += 0.5
        _, hf, ht = best
        method = "auto-picked inside researched range"
    _, bends, climb = score(hf, ht)

    # Villages in order
    rev = sorted(load(CACHE / f"{cfg['out']}.rev.json", []), key=lambda x: x["km"])
    vill, towns = [{"km": 0, "name": start["name"]}], []
    for x in rev:
        a = x["address"]
        n = a.get("village") or a.get("town") or a.get("hamlet") or a.get("suburb") or a.get("city")
        if not n or n in ("Pune", "Ward 12") or n.startswith("Ward") or any(0x900 <= ord(c) < 0x980 for c in n):
            continue
        if any(v["name"] == n for v in vill) or x["km"] - vill[-1]["km"] < 0.5:
            continue
        vill.append({"km": x["km"], "name": n})
        if a.get("town"):
            towns.append({"km": x["km"], "name": n})
    # Places the research named (Kaas Lake, Aare Ware, ...) that the map data does not list as villages.
    for nm in cfg.get("named", []):
        off_n, km_n = line.snap(nm["at"])
        if off_n <= 1.0 and not any(v["name"].split()[0].lower() == nm["name"].split()[0].lower() and abs(v["km"] - km_n) < 3 for v in vill):
            vill.append({"km": round(km_n, 1), "name": nm["name"]})
    vill.sort(key=lambda v: v["km"])
    # Do not repeat the end town if the last lookup already named it.
    if vill[-1]["name"].split()[0].lower() == cfg["endName"].split()[0].lower() and KM - vill[-1]["km"] < 3:
        vill.pop()
    vill.append({"km": KM, "name": cfg["endName"]})
    near = lambda k: min(vill, key=lambda v: abs(v["km"] - k))["name"]

    # Turns
    turns, k = [], 0.0
    for leg in route["legs"]:
        for s in leg["steps"]:
            m, t, mod = s["maneuver"], s["maneuver"]["type"], s["maneuver"].get("modifier", "")
            if t in ("turn", "fork", "roundabout", "rotary", "end of road", "on ramp", "off ramp", "merge") and mod != "straight":
                road = s.get("name") or s.get("ref") or ""
                if t in ("roundabout", "rotary"):
                    txt = f"Roundabout, exit {m.get('exit', '?')}"
                elif t == "fork":
                    txt = f"Keep {mod}"
                else:
                    txt = mod.capitalize() or t.capitalize()
                if road:
                    txt += f" onto {road}"
                turns.append({"km": round(k / route["distance"] * KM, 1), "text": txt})
            k += s["distance"]

    # Stops and dead zones placed by km; anything over 1.5 km from the road is skipped.
    pois, dead, skipped = [], [], []
    for p in cfg["pois"]:
        off, km = line.snap(p["at"])
        if off <= 1.5:
            pois.append({"km": round(km, 1), "kind": p["kind"], "name": p["name"], "at": [round(p["at"][0], 5), round(p["at"][1], 5)]})
        else:
            skipped.append(f"{p['name']}: {off:.1f} km off the route")
    for z in cfg["deadZones"]:
        off, km = line.snap(z["at"])
        if off <= 1.5:
            dead.append({"fromKm": round(km, 1), "toKm": round(km, 1), "note": z["note"]})
        else:
            skipped.append(f"dead zone: {off:.1f} km off the route")

    # Geometry for the app
    simple = [[round(a, 5), round(b, 5)] for a, b in rdp(full, 0.0002)]
    step = max(1, len(ks) // 150)
    elev = [[round(ks[i], 1), round(el[i])] for i in range(0, len(ks), step)]
    if elev[-1][0] != round(ks[-1], 1):
        elev.append([round(ks[-1], 1), round(el[-1])])
    lab = [{"name": start["name"], "at": full[0], "k": 0}]
    for t in towns + vill[1:-1]:
        if (t["km"] > 15 and all(abs(t["km"] - l["k"]) > 16 for l in lab) and KM - t["km"] > 10
                and len(lab) < 5 and min(abs(t["km"] - hf), abs(t["km"] - ht)) > 6):
            j = min(range(len(cum)), key=lambda i: abs(cum[i] - t["km"]))
            lab.append({"name": t["name"], "at": full[j], "k": t["km"]})
    lab.append({"name": "Turn back", "at": full[-1], "k": KM})
    places = [{"name": l["name"], "at": [round(l["at"][0], 5), round(l["at"][1], 5)], "anchor": "middle", "dy": (-14 if i % 2 == 0 else 24)}
              for i, l in enumerate(lab)]
    sample = full[::5]
    water = []
    for n, p in polys.items():
        pp = p[:: max(1, len(p) // 80)]
        if min(math.hypot((a[0] - b[0]) * 105, (a[1] - b[1]) * 111) for a in sample for b in pp) < 3:
            water.append([[round(a, 5), round(b, 5)] for a, b in p])

    notes = [f"{f['village']}: {f['note']}" for f in R["fuel"] + R["food"] if f.get("lat") is None and f.get("note")]
    facts = {
        "difficulty": R["difficulty"], "difficultyWhy": R["difficultyWhy"],
        "bestMonths": R.get("bestMonths") or "Not confirmed yet",
        "avoid": avoid_text(R),
        "researchKm": R.get("kmOneWay"), "hazards": R["hazards"], "filming": R["filming"], "rules": R["rules"], "gaps": R["gaps"],
        "highlightWhy": R["highlight"]["why"], "highlightMethod": method,
        "highlightResearched": f"{R['highlight']['from']['name']} to {R['highlight']['to']['name']}",
        "sources": [{"title": s["title"], "url": s["url"], "date": s.get("date")} for s in R["sources"] if s["url"].startswith("https://")],
    }
    out = {
        "kmOneWay": KM,
        "startName": start["name"],
        "highlight": {"fromKm": round(hf, 1), "toKm": round(ht, 1), "name": f"{near(hf)} to {near(ht)}"},
        "facts": facts,
        "geo": {"line": simple, "elev": elev, "water": water, "places": places},
        "roadbook": {
            "villages": vill, "turns": turns, "pois": pois, "deadZones": dead,
            "emergency": [
                {"label": "Emergency (police, fire, ambulance)", "number": "112"},
                {"label": "Ambulance", "number": "108"},
                {"label": "National highway helpline", "number": "1033"},
            ],
            "notes": notes,
        },
    }
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / f"{cfg['out']}.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{cfg['out']}: {KM} km (research {R.get('kmOneWay')}) | best {hf:.1f}-{ht:.1f} km ({ht - hf:.1f}) [{method}] "
          f"| bends {round(bends)} climb {round(climb)} | villages {len(vill)} turns {len(turns)} stops {len(pois)} lakes {len(water)}")
    if off_a > 1:
        print(f"   warning: highlight range start is {off_a:.1f} km off the route")
    for s in skipped:
        print("   skipped:", s)


def main():
    args = sys.argv[1:]
    refresh = "--refresh" in args
    only = [a for a in args if not a.startswith("--")]
    conf = load(ROOT / "scripts" / "routes.config.json")
    default_research = load(ROOT / conf["research"])
    polys = lakes(conf["lakes"])
    for cfg in conf["routes"]:
        if only and cfg["out"] not in only:
            continue
        # A route can have its own start town and its own research file.
        start = cfg.get("start", conf["start"])
        research = load(ROOT / cfg["research"]) if cfg.get("research") else default_research
        route, km, line = fetch(cfg, start["at"], refresh)
        assemble(cfg, start, research, polys, route, km, line)


if __name__ == "__main__":
    main()
