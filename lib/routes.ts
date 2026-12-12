// Route types and the catalogue. Road books are members-only: import them only on the server.
import type { LonLat } from "./geo";

export type Difficulty = "Beginner" | "Intermediate" | "Expert";

export interface RouteGeo {
  line: LonLat[];
  /** [km from start, metres] */
  elev: [number, number][];
  water?: LonLat[][];
  places: { name: string; at: LonLat; anchor: "start" | "middle" | "end"; dy: number }[];
}

/** The short stretch worth riding and filming. Shown free: it is the hook. */
export interface Highlight {
  fromKm: number;
  toKm: number;
  name: string;
  why: string;
}

/** A rider who told us their favourite part of the road and let us link their video. Add only with their permission. */
export interface CreatorCredit {
  name: string;
  /** Instagram handle, without the @. */
  instagram: string;
  videoUrl: string;
  /** Their pick in their words. No km unless they gave them: it may differ from our best stretch. */
  pick: string;
}

export interface RouteMeta {
  slug: string;
  creatorCredits?: CreatorCredit[];
  highlight: Highlight;
  title: string;
  region: string;
  summary: string;
  difficulty: Difficulty;
  kmOneWay: number;
  rideTime: string;
  season: string;
  /** Has a full page, check-ins and the Maps link. */
  open: boolean;
  /** Ridden by the founder: shows the "Ridden by us" label. */
  riddenByUs: boolean;
  /** Shown at the top of the route page when something must be checked before riding. */
  warning?: string;
  startName: string;
  facts: RouteFacts;
}

/** Researched facts with sources. Public: closures and hazards are safety information. */
export interface RouteFacts {
  difficultyWhy: string;
  bestMonths: string;
  avoid: string;
  hazards: string[];
  filming: string[];
  rules: string[];
  gaps: string[];
  highlightResearched: string;
  highlightMethod: string;
  highlightWhy: string;
  /** One-way km as given by the sources, for comparison with ours. */
  researchKm: number | null;
  sources: { title: string; url: string; date: string | null }[];
}

export type PoiKind = "fuel" | "food" | "hospital" | "clinic" | "police" | "puncture";

export interface RoadBook {
  villages: { km: number; name: string }[];
  turns: { km: number; text: string }[];
  pois: { km: number; kind: PoiKind; name: string; at: LonLat }[];
  deadZones: { fromKm: number; toKm: number; note?: string }[];
  emergency: { label: string; number: string }[];
  notes: string[];
}

export interface Route extends RouteMeta {
  geo: RouteGeo;
  roadbook: RoadBook;
}
