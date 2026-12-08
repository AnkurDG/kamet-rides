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
  // Coast, Nashik, Kolhapur and Satara routes
  "kmOneWay is 22 km (Ratnagiri to Aare Ware, Outlook) plus about 8 km (Aare Ware to Ganpatipule, MakeMyTrip), so about 30 and approximate":
    "Distance is approximate: about 22 km to Aare Ware plus about 8 km to Ganpatipule.",
  "Busy national highway with heavy vehicles. A 2025 guide says Kasara Ghat reverse curves are slippery, with 12 minor accidents in July 2025 per Thane RTO; that guide is AI-generated, so treat as unconfirmed.":
    "Busy national highway with heavy vehicles. The Kasara ghat reverse curves are said to be slippery in the rain; not confirmed.",
  "Monsoon and winter (Savaari)":
    "Monsoon and winter.",
  "Heavy-rain days: landslides hit Kasara Ghat on 7 July 2026 and a retaining wall collapsed on the old ghat on 11 July 2026. Latest status (2026-07): Landslide on 7 July 2026 was cleared and traffic restored within an hour (Free Press Journal).":
    "Heavy-rain days: landslides hit Kasara ghat on 7 July 2026 and a retaining wall collapsed on the old ghat on 11 July 2026. The 7 July landslide was cleared within an hour.",
  "Old Kasara Ghat was closed 8am to 6pm on set days for repairs in Feb to Mar 2025; check for new notices (Native Planet, Free Press Journal)":
    "Old Kasara ghat was closed 8 am to 6 pm on set days for repairs in Feb to Mar 2025; check for new notices.",
  "Samruddhi Expressway work near Igatpuri has diverted traffic onto the old highway (Native Planet, 2026)":
    "Samruddhi Expressway work near Igatpuri has diverted traffic onto the old highway (2026).",
  "Monsoon: landslides and cracks in the road. Latest status (2026-08): Closed to heavy vehicles until further orders on 1 Aug 2026 (Punekar News); status for two-wheelers not stated.":
    "Monsoon: landslides and cracks in the road. Closed to heavy vehicles from 1 Aug 2026 until further orders; two-wheeler access not stated.",
  "Landslides and cave-ins during monsoon 2026; heavy vehicles diverted (Times of India via inkl, Punekar News)":
    "Landslides and cave-ins during monsoon 2026; heavy vehicles diverted.",
  "A rider reports mist and worsening roads from heavy vehicles near Amba village at dusk (Tripoto, undated)":
    "Mist and roads worn by heavy vehicles near Amba village at dusk (older report).",
  "Only Amba Ghat's own coordinate is sourced (Wikipedia); the highlight start is approximate and the Malkapur coordinates are missing":
    "The best stretch start is approximate.",
  "A Tripoto rider calls it a beautiful ghat road they did not want to miss; an xBhp rider says it is a far better ride than NH17 even when patchy after rain.":
    "Riders call it a beautiful ghat road and a far better ride than NH17, even when patchy after rain.",
  "Satara to Kaas is a hill road; riders say the Kaas road is lonely and not to be ridden in the evening. One older xBhp report found the direct approach turned to mud and gravel. No current surface report found.":
    "Satara to Kaas is a hill road; riders say the Kaas road is lonely and not for evening rides. An older report found the direct approach turned to mud and gravel. No current surface report.",
  "Flower season July to September (Thrillophilia, Free Press Journal)":
    "Flower season, July to September.",
  "Evening rides; peak flower weekends. Latest status: No closure report found for Satara to Kaas. Mahabaleshwar to Tapola had a landslide closure (Free Press Journal, undated), which is a different road.":
    "Evening rides and peak flower weekends. No closure reported for Satara to Kaas.",
  "Dirt, gravel or marsh off the main road; one rider's bike got stuck near Bamnoli (scoutmytrip, undated)":
    "Dirt, gravel or marsh off the main road; a bike has got stuck near Bamnoli (older report).",
  "kmOneWay 53 is Alibaug to Murud-Janjira per Explurger; approximate":
    "Distance is approximate: about 53 km from Alibaug to Murud-Janjira.",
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
