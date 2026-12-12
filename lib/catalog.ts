// Server-only: holds members-only road books. Never import from a client component.
import alibaugMurud from "@/data/routes/alibaug-murud.json";
import kolhapurAmba from "@/data/routes/kolhapur-amba.json";
import lavasa from "@/data/routes/lavasa.json";
import mahabaleshwar from "@/data/routes/mahabaleshwar.json";
import malshej from "@/data/routes/malshej.json";
import ratnagiriGanpatipule from "@/data/routes/ratnagiri-ganpatipule.json";
import sataraKaas from "@/data/routes/satara-kaas.json";
import tamhini from "@/data/routes/tamhini.json";
import thaneTrimbakeshwar from "@/data/routes/thane-trimbakeshwar.json";
import varandha from "@/data/routes/varandha.json";
import { publicText } from "./publicText";
import type { CreatorCredit, Difficulty, Route, RouteFacts, RouteMeta } from "./routes";

/** Shape of data/routes/*.json, generated from map data plus the research file. */
interface Generated {
  kmOneWay: number;
  startName?: string;
  highlight: { fromKm: number; toKm: number; name: string };
  facts: RouteFacts & { difficulty: string };
  geo: unknown;
  roadbook: unknown;
}

interface Written {
  slug: string;
  title: string;
  region: string;
  summary: string;
  /** Overrides the place-name highlight label. */
  highlightName: string;
  riddenByUs?: boolean;
  warning?: string;
  creatorCredits?: CreatorCredit[];
}

/** Riding time for the round trip at 32-40 km/h average, without long stops. */
function rideTime(kmOneWay: number): string {
  const lo = Math.round((kmOneWay * 2) / 40);
  const hi = Math.round((kmOneWay * 2) / 32);
  return lo === hi ? `about ${lo} hours` : `${lo}–${hi} hours`;
}

const DIFFICULTIES: Difficulty[] = ["Beginner", "Intermediate", "Expert"];

function make(w: Written, g: Generated): Route {
  const { difficulty, ...facts } = publicText(g.facts);
  return {
    ...w,
    startName: g.startName ?? "Shaniwar Wada",
    difficulty: DIFFICULTIES.includes(difficulty as Difficulty) ? (difficulty as Difficulty) : "Intermediate",
    season: facts.bestMonths,
    kmOneWay: g.kmOneWay,
    rideTime: rideTime(g.kmOneWay),
    open: true,
    riddenByUs: w.riddenByUs ?? false,
    facts,
    highlight: { fromKm: g.highlight.fromKm, toKm: g.highlight.toKm, name: w.highlightName, why: facts.highlightWhy },
    geo: g.geo as Route["geo"],
    roadbook: publicText(g.roadbook) as Route["roadbook"],
  };
}

// Ranked as in the research (docs/research-prompt.md). Titles and summaries are ours; facts come from the research file.
const ROUTES: Route[] = [
  make(
    {
      slug: "kharadi-tamhini-ghat",
      riddenByUs: true,
      title: "Tamhini Ghat",
      region: "Pune · Paud · Mulshi · Tamhini",
      summary: "Out on Paud Road, past Mulshi lake, over Tamhini and down the ghat towards Vile and the Konkan.",
      highlightName: "Tamhini ghat descent",
      creatorCredits: [
        {
          name: "Aarush Rides",
          instagram: "aarush.rides",
          videoUrl: "https://www.youtube.com/watch?v=uCszJ7tsf5Q",
          pick: "The best 10 km is when you reach the other side of the ghat towards the coast, with the curves and twisties.",
        },
      ],
    },
    tamhini,
  ),
  make(
    {
      slug: "lavasa",
      riddenByUs: true,
      title: "Lavasa via Temghar",
      region: "Pune · Pirangut · Temghar · Lavasa",
      summary: "Past Pirangut, then the Temghar hill road into the Lavasa valley. A Sunday-morning favourite with Pune riders.",
      highlightName: "Temghar–Lavasa hill road",
    },
    lavasa,
  ),
  make(
    {
      slug: "varandha-ghat",
      title: "Varandha Ghat",
      region: "Pune · Bhor · Mahad road",
      summary: "South on NH48 to Bhor, then the narrow Bhor–Mahad road down Varandha ghat. Often closed in the monsoon.",
      highlightName: "Varandha ghat",
      creatorCredits: [
        {
          name: "Aasim Desai",
          instagram: "aasimdesaii",
          videoUrl: "https://www.youtube.com/watch?v=zXr7UzRivEo",
          pick: "From the Varandha Ghat viewpoint towards the descent, for the views.",
        },
      ],
    },
    varandha,
  ),
  make(
    {
      slug: "malshej-ghat",
      title: "Malshej Ghat",
      region: "Pune · Narayangaon · Junnar · Malshej",
      summary: "North through Chakan and Narayangaon, past Junnar, up to the Malshej plateau. Check NH-61 closures first.",
      highlightName: "Junnar side climb to Malshej",
    },
    malshej,
  ),
  make(
    {
      slug: "mahabaleshwar",
      riddenByUs: true,
      title: "Mahabaleshwar via Pasarni Ghat",
      region: "Pune · Shirwal · Wai · Panchgani",
      summary: "Fast NH48 to Shirwal, then Wai and the narrow Pasarni ghat up to Panchgani and Mahabaleshwar.",
      highlightName: "Pasarni ghat, Wai to Panchgani",
    },
    mahabaleshwar,
  ),
  make(
    {
      slug: "ratnagiri-ganpatipule",
      title: "Ratnagiri to Ganpatipule coast",
      region: "Ratnagiri · Aare Ware · Ganpatipule",
      summary: "Along the Konkan coast past Aare Ware beach to Ganpatipule. Riders call the coast road scenic; there is no recent surface report yet.",
      highlightName: "Aare Ware coastal road",
    },
    ratnagiriGanpatipule,
  ),
  make(
    {
      slug: "kasara-trimbakeshwar",
      title: "Kasara Ghat to Trimbakeshwar",
      region: "Thane · Kasara · Igatpuri · Nashik",
      summary: "From Thane up the Kasara ghat road and past Igatpuri to Trimbakeshwar. The ghat had landslides in July 2026, so check before riding.",
      highlightName: "Kasara to Igatpuri ghat climb",
      warning: "Kasara ghat had landslides in July 2026. Check the road is open, and avoid it on heavy-rain days.",
    },
    thaneTrimbakeshwar,
  ),
  make(
    {
      slug: "kolhapur-amba-ghat",
      title: "Kolhapur to Amba Ghat",
      region: "Kolhapur · Malkapur · Amba",
      summary: "West from Kolhapur to the Amba ghat road on the way to Ratnagiri. Closed to heavy vehicles after 2026 landslides; two-wheeler access is not confirmed.",
      highlightName: "Amba ghat approach",
      warning: "Amba ghat was closed to heavy vehicles after 2026 landslides. Whether two-wheelers are allowed is not confirmed, so check locally first.",
    },
    kolhapurAmba,
  ),
  make(
    {
      slug: "satara-kaas-koyna",
      title: "Satara to Kaas and Koyna",
      region: "Satara · Kaas · Bamnoli",
      summary: "A hill road from Satara up to Kaas plateau, then on to the Koyna backwater at Bamnoli.",
      highlightName: "Satara to Kaas hill road",
    },
    sataraKaas,
  ),
  make(
    {
      slug: "alibaug-murud",
      title: "Alibaug to Murud coast",
      region: "Alibaug · Revdanda · Kashid · Murud",
      summary: "A flat coastal road past Revdanda and Kashid to Murud. The weakest research of the set: one source for the best stretch and nothing recent.",
      highlightName: "Kashid to Murud coast road",
    },
    alibaugMurud,
  ),
];

/** Roads we plan to ride. Names only: no map data or facts until they are checked, so no page of their own. */
export const PLANNED_ROADS: { title: string; region: string }[] = [
  { title: "Bhandardara", region: "Ahmednagar · Bhandardara" },
  { title: "Koyna to Raghuveer Ghat", region: "Satara · Koyna" },
  { title: "Ratnagiri to Tarkarli coast", region: "Konkan · Ratnagiri · Malvan · Tarkarli" },
  { title: "Trimbak to Ghoti", region: "Nashik · Trimbak · Ghoti" },
  { title: "Nashik to Saputara", region: "Nashik · Saputara (Gujarat border)" },
  { title: "Chikhaldara", region: "Vidarbha · Amravati · Chikhaldara" },
];

export function listRoutes(): RouteMeta[] {
  return ROUTES.map(({ geo: _g, roadbook: _r, ...meta }) => meta);
}

export function getRoute(slug: string): Route | null {
  return ROUTES.find((r) => r.slug === slug) ?? null;
}

/** Routes riders can use. Only the planned roads have no page yet. */
export function getOpenRoute(slug: string): Route | null {
  const r = getRoute(slug);
  return r?.open ? r : null;
}

export function openRoutes(): RouteMeta[] {
  return listRoutes().filter((r) => r.open);
}
