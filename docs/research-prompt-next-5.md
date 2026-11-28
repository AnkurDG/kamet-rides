# Research prompt: the next 5 routes in Maharashtra, with the best stretch

Paste everything below the line into a research tool that can browse the web (Claude with web search, Perplexity, ChatGPT search). Save the JSON it returns in `docs/research/next-5.json`, then follow `scripts/README.md` to load it. Check every result on a map or by riding before publishing.

---

You are researching motorcycle riding routes for a ride-route app for riders in India. The app shows each route on an animated map, gives an offline village-by-village road book, and marks one short **best stretch** per route: the best 10-15 km of road for riding and filming (bends, climbs, views, lakeside or forest sections).

## Task

Find the **next 5 best riding routes in Maharashtra**. Rank them by how good the riding is, not by how famous the destination is.

**Already covered, so do not repeat them or close variants:**
1. Pune to Tamhini Ghat (via Paud and Mulshi, down to Vile)
2. Pune to Lavasa via Pirangut and Temghar
3. Pune to Varandha Ghat (via Bhor, to Mahad)
4. Pune to Malshej Ghat (via Narayangaon and Junnar)
5. Pune to Mahabaleshwar via Wai and Pasarni Ghat

**Variety wanted.** The 5 should come from at least 3 different regions and starting cities (for example Mumbai or Thane, Nashik, Kolhapur, Satara, Pune again, the Konkan coast). Include at least one coastal or Konkan road, one that is not a ghat (a plateau, lake, coastal or long scenic road), and no more than 2 starting from Pune. Roads I want you to consider, but do not have to pick: Kasara Ghat and Igatpuri, Nashik to Trimbakeshwar and Harihar, Kolhapur to Amba Ghat, Satara to Koyna and Kaas, Velhe to Madhe Ghat and Torna, Panshet and Pawna, Ganpatipule coastal road, Kashid and Murud coastal road, Bhimashankar, Tapola. If a road in this list is poor for riding, say so and leave it out.

## Sources

Use and cite: Team-BHP and xBhp ride reports, riding-club and Royal Enfield or Triumph owner-group reports, Reddit (r/IndianBikes, r/pune, r/mumbai), YouTube ride videos (description and comments), Instagram ride posts that a search result shows, recent Google Maps reviews of the road and of eateries, Maharashtra Tourism and MTDC, and news reports about closures, landslides and road work. Prefer sources from the last 2 years and give the date of each. Do not invent facts. If you cannot confirm something, write `null` and list it under `gaps`.

## Rules for accuracy

- **Closures and conditions matter most.** For each route say whether it was open at the most recent source, with that source's date. Monsoon closures, landslides and widening work are common.
- **Two independent sources** (different riders or outlets) should support the best stretch. If only one does, say so.
- **Coordinates:** every village or town in `via`, and the start and end of the best stretch, needs `lat` and `lon` to 5 decimals, placed **on the road** (not the village centre if that is off the road). If you are unsure, give your best value and add the place to `gaps` as "approximate". Never leave the best-stretch coordinates empty; give your best estimate and mark it.
- **Best stretch length must be 10-15 km.** If the real stretch is longer or shorter, pick the best 10-15 km inside it and say so.
- Do not give private phone numbers or personal details.

## Return, for each route

- Start place (city centre or standard start) with coordinates
- `via` towns and villages in riding order, with coordinates, enough to force the right road where there are two ways (for example the old highway versus an expressway)
- The turn-back point and why riders stop there
- One-way distance in km and typical riding time
- Difficulty: Beginner, Intermediate or Expert, with a reason (surface, traffic, gradient, hairpins)
- Best months and months to avoid
- **Best stretch:** from and to (name and coordinates), length in km, what makes it special, and a second candidate if riders disagree
- Filming notes: safe places to stop and set up a camera at the start of the best stretch, and where stopping is unsafe or banned
- Fuel pumps on or near the route, and the last pump before a long gap
- Food places riders recommend, noting veg or non-veg
- Mobile network dead zones, with the operator if known
- Hazards: surface, blind hairpins, police or forest check posts and timings, tolls, night closures, weekend crowds
- Nearest hospital and police station to the best stretch
- Rules, entry fees and permits
- Sources with dates, and `gaps`

## Output

Return **one JSON array**, with nothing before or after it, in this shape:

```json
[
  {
    "name": "Kolhapur to Amba Ghat",
    "rank": 1,
    "region": "Kolhapur",
    "start": { "name": "Kolhapur city", "lat": 0, "lon": 0 },
    "via": [ { "name": "...", "lat": 0, "lon": 0 } ],
    "turnBack": { "name": "...", "lat": 0, "lon": 0, "why": "..." },
    "kmOneWay": 0,
    "rideTime": "...",
    "difficulty": "Intermediate",
    "difficultyWhy": "...",
    "bestMonths": "...",
    "avoid": "...",
    "openStatus": { "open": true, "asOf": "YYYY-MM", "source": "..." },
    "highlight": {
      "from": { "name": "...", "lat": 0, "lon": 0 },
      "to": { "name": "...", "lat": 0, "lon": 0 },
      "km": 0,
      "why": "...",
      "alternative": null,
      "supportedBy": 2
    },
    "filming": ["..."],
    "fuel": [ { "name": "...", "village": "...", "lat": 0, "lon": 0, "note": "..." } ],
    "food": [ { "name": "...", "village": "...", "lat": 0, "lon": 0, "diet": "veg | non-veg | both", "note": "..." } ],
    "deadZones": [ { "from": "...", "to": "...", "networks": "...", "note": "..." } ],
    "hazards": ["..."],
    "emergency": [ { "type": "hospital", "name": "...", "lat": 0, "lon": 0 } ],
    "rules": ["..."],
    "sources": [ { "title": "...", "url": "...", "date": "YYYY-MM" } ],
    "gaps": ["what you could not confirm"]
  }
]
```
