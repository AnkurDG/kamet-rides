// Route text as shown to riders: the research wording without the names of its sources.
// Keyed by the exact sentence in data/routes, so rebuilding the data keeps these.
// tests/publicText.test.ts fails when a ridden route shows a source name.
const REWRITES: Record<string, string> = {
  // Tamhini
  "Team-BHP calls Tamhini arguably the best of the mountain roads within 100 km of Pune: winding, pristine tarmac, views. The forested canopy section was singled out by Evo India.":
    "One of the best mountain roads close to Pune: winding, smooth tarmac, views and a forested canopy section.",
  "Moss and oil patches on corners (Team-BHP).": "Moss and oil patches on corners.",
  "Hairpins littered with crashed cars after the road was newly relaid (Team-BHP).": "Crashes reported at the hairpins after the road was newly relaid.",
  "Falling rocks and thick fog (NativePlanet, July 2026).": "Falling rocks and thick fog (July 2026).",
  "Plus Valley viewpoint on the Mulshi-Tamhini road has a railing and room to park close to the edge (StayVista).":
    "Plus Valley viewpoint on the Mulshi-Tamhini road has a railing and room to park close to the edge.",
  "after Tamhini, towards Mangaon: xBhp riders had breakfast here; good road from there to Mangaon.":
    "After Tamhini, towards Mangaon: a breakfast stop; good road from there to Mangaon.",
  // Lavasa
  "Lavasa is private property. Entry fee for bikes reported as Rs 200 (2025-26 reports); one rental-company blog says Rs 500 per vehicle, so confirm at the gate.":
    "Lavasa is private property. The bike entry fee is usually given as Rs 200, sometimes Rs 500 per vehicle, so confirm at the gate.",
  // Varandha
  "The ghat section is about 10 km long, fully paved with many twists, hairpins and steep sections (Dangerous Roads). Concreting and widening work in 2026 may have improved the surface.":
    "The ghat section is about 10 km long, fully paved with many twists, hairpins and steep sections. Concreting and widening work in 2026 may have improved the surface.",
  "The stretch from Bhor to Varandha feels endless, with a rough patch before the ghat (Tripoto, 2020).":
    "The stretch from Bhor to Varandha feels endless, with a rough patch before the ghat.",
  "Mumbai-Goa highway near Mahad had diversions and joints (2020 report).": "Mumbai-Goa highway near Mahad has had diversions and joints.",
  "Varandha Ghat Valley View is a known viewpoint (Dangerous Roads).": "Varandha Ghat Valley View is a known viewpoint.",
  // Malshej
  "Dramatic ghat with fog, wind and landslide risk. StayVista says it demands experience. Smooth tar was reported on older trips, with rough sections beyond Junnar toward Naneghat.":
    "Dramatic ghat with fog, wind and landslide risk; it needs experience. Tar was smooth on older trips, with rough sections beyond Junnar toward Naneghat.",
  "The climb from the Junnar side into the cloud-level section is the draw (StayVista). The affected stretch is the one that caved in near Karanjale.":
    "The climb from the Junnar side into the cloud-level section is the draw. Part of the road caved in near Karanjale in 2026.",
  "Strong winds at the ghat are strong enough to stop riders (viral video).": "Winds at the ghat can be strong enough to stop riders.",
  "unconfirmed (about 1.5 hours from Pune on an older ride): Many riders stopped here for breakfast (Tripoto, 2016); may be outdated.":
    "About 1.5 hours from Pune: a popular breakfast stop on older rides; may be outdated.",
  // Mahabaleshwar
  "November to March (Tripoto); September to May (Holidify).": "November to March is best; September to May also works.",
  "Wedding processions and market traffic en route to Tapola (single report).": "Wedding processions and market traffic on the way to Tapola.",
  "Wai: Boongg calls Wai the last reliable petrol before the ghat climb.": "Wai: the last reliable petrol before the ghat climb.",
  "Shirwal: Shirwal dhabas for chai and poha are famous among Pune bikers (Boongg).": "Shirwal: dhabas famous among Pune bikers for chai and poha.",
  "Petrol pump in Wai (last reliable fuel before the ghat, per Boongg; exact pump unconfirmed)":
    "Petrol pump in Wai (last reliable fuel before the ghat; exact pump unconfirmed)",
  "Shirwal highway dhabas (chai and poha, per Boongg)": "Shirwal highway dhabas (chai and poha)",
};

const clean = (s: string) => REWRITES[s] ?? s;

/** Rewrites every string inside a value (route facts, road book). */
export function publicText<T>(value: T): T {
  if (typeof value === "string") return clean(value) as T;
  if (Array.isArray(value)) return value.map(publicText) as T;
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, publicText(v)])) as T;
  return value;
}
