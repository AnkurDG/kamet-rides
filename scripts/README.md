# Route data scripts

`build_routes.py` makes the route files the app reads (`data/routes/*.json`).

## Rebuild

From the `ride-routes` folder:

```
python -I scripts/build_routes.py                    # all routes, from saved map data
python -I scripts/build_routes.py lavasa             # one route
python -I scripts/build_routes.py --refresh lavasa   # download that route's map data again
```

## Add or change a route

1. Run the research prompt in `docs/research-prompt.md` and save its JSON in `docs/research/`. Point `research` in `routes.config.json` at it.
2. Add an entry to `routes.config.json`:
   - `rank`: which route in the research file to take facts from.
   - `via`: `[lon, lat]` points that force the right road (a town on it, not a dam or a viewpoint off it). Use as few as possible, because each one can add small in-town detours.
   - `end`: the turn-back point, on the road.
   - `highlightRange`: where riders say the best part is. With `null` as the second point the range runs to the end. If the range is 8–16 km it is used as given; if longer, the script picks the 10–15 km inside it with the most bends and climbing.
   - `pois` and `deadZones`: only with real coordinates. Anything over 1.5 km from the road is skipped and reported.
3. Run the script and read its output. Check the one-way km against the research, and look for warnings and skipped items.
4. Add the route to `lib/catalog.ts` with its title, region, summary and highlight name.
5. Copy its `via` points into `VIA` in `lib/gmaps.ts`, which builds the Google Maps link.

## Saved map data

`scripts/.cache` holds the downloaded road lines, elevation, village names and lake outlines. It is kept in the project so the same routes can be rebuilt later, even if the map services change their answers. The services are free and ask for light use, so keep the delays in the script.
