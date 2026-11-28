# Research prompt: best riding roads around Pune

Paste everything below the line into a research tool that can browse the web (Claude with web search, Perplexity, ChatGPT search). Run it once per batch of routes. Save the JSON it returns in `docs/research/`, then follow `scripts/README.md` to load it into the app.

---

You are researching motorcycle riding routes for an app for riders in Pune, India. The app shows each route on an animated map, gives an offline village-by-village road book, and marks one short **highlight stretch** per route: the best 10–15 km of road for riding and filming (bends, views, ghat climbs, lakeside or forest sections).

## Task

Find the **10 most beautiful, rideable roads within 200 km of Pune** that are popular with motorcycle riders. Cover different directions from Pune (west ghats, Lavasa/Mulshi, Bhor/Varandha, Junnar/Malshej, Bhimashankar, Lonavala/Pawna, Sinhagad/Panshet, Satara/Kaas, Konkan descents). Rank them by how good the riding is, not by how famous the destination is.

Use and cite sources such as: Team-BHP and xBhp travelogues, Royal Enfield and other riding-club ride reports, Reddit (r/pune, r/IndianBikes), YouTube ride videos (use the description and comments), recent Google Maps reviews of the road and of dhabas, Maharashtra Tourism and MTDC pages, and news reports about closures and road work. Prefer sources from the last 2 years. Do not invent facts. If something is not found, write `null` and say so in `gaps`.

## For each route, return

- Start: assume riders start from central Pune unless a different start is standard.
- The road sequence as named villages and towns, in order, with **latitude and longitude for each** (5 decimals), so I can rebuild the exact line. Include enough points to force the right road where there are two ways (for example the old highway vs. the expressway).
- The point where riders usually turn back or finish, and why.
- Distance one way (km) and typical riding time.
- Difficulty: Beginner, Intermediate or Expert, with one line of reasoning (surface, traffic, gradient, hairpins).
- Best months and months to avoid. Monsoon closures, landslide history, fog.
- **Highlight stretch** (10–15 km): start and end place names with coordinates, length, and what makes it special. If riders disagree, give the two best candidates.
- Filming notes: safe places to stop and set up a camera at the start of the highlight, viewpoints, and where stopping is unsafe or not allowed.
- Fuel pumps on or near the route: name, village, coordinates, and the last pump before a long gap.
- Food: dhabas or restaurants riders recommend, with village and coordinates.
- Mobile network dead zones: from where to where, and which network (Jio, Airtel, Vi, BSNL) if known.
- Hazards: bad patches, blind hairpins, police check points, toll points, forest check posts and their timings, night closures, tourist crowds and parking issues on weekends.
- Emergency: nearest hospital and police station to the highlight stretch, with coordinates.
- Puncture or tyre shops along the way.
- Rules: entry fees, permits, restricted areas (for example dam areas or private townships), drone rules.

## Output format

Return **one JSON array**, nothing else before or after it. Use this shape for each route:

```json
{
  "name": "Pune to Tamhini Ghat",
  "rank": 1,
  "start": { "name": "Shaniwar Wada, Pune", "lat": 18.51953, "lon": 73.85535 },
  "via": [ { "name": "Paud", "lat": 18.52427, "lon": 73.61551 } ],
  "turnBack": { "name": "...", "lat": 0, "lon": 0, "why": "..." },
  "kmOneWay": 0,
  "rideTime": "...",
  "difficulty": "Intermediate",
  "difficultyWhy": "...",
  "bestMonths": "...",
  "avoid": "...",
  "highlight": {
    "from": { "name": "...", "lat": 0, "lon": 0 },
    "to": { "name": "...", "lat": 0, "lon": 0 },
    "km": 0,
    "why": "...",
    "alternative": null
  },
  "filming": ["..."],
  "fuel": [ { "name": "...", "village": "...", "lat": 0, "lon": 0, "note": "last fuel before ..." } ],
  "food": [ { "name": "...", "village": "...", "lat": 0, "lon": 0, "note": "..." } ],
  "deadZones": [ { "from": "...", "to": "...", "networks": "...", "note": "..." } ],
  "hazards": ["..."],
  "emergency": [ { "type": "hospital", "name": "...", "lat": 0, "lon": 0 } ],
  "puncture": [ { "name": "...", "village": "...", "lat": 0, "lon": 0 } ],
  "rules": ["..."],
  "sources": [ { "title": "...", "url": "...", "date": "YYYY-MM" } ],
  "gaps": ["what you could not confirm"]
}
```

Rules for the answer:
- Every fact must come from a cited source, or be marked as unconfirmed in `gaps`.
- Coordinates must be real places on the road. If you are not sure of a coordinate, give the place name and put `null` for lat and lon.
- Do not include private phone numbers or personal details.
