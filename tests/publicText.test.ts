import { describe, expect, it } from "vitest";
import { getRoute, listRoutes } from "@/lib/catalog";

const SOURCES = /Team-BHP|xBhp|Boongg|StayVista|NativePlanet|Native Planet|Tripoto|Holidify|Punekar|Free Press|Times of India|Savaari|Thrillophilia|MakeMyTrip|Explurger|scoutmytrip|Evo India|Dangerous Roads|Wikipedia|viral video|AI-generated|company blog/i;

describe("public route text", () => {
  it("names no sources on ridden routes", () => {
    const ridden = listRoutes().filter((r) => r.ridden);
    expect(ridden.length).toBeGreaterThan(0);
    for (const { slug } of ridden) {
      const r = getRoute(slug)!;
      const { sources: _s, ...facts } = r.facts;
      const shown = JSON.stringify([facts, r.season, r.highlight.why, r.summary, r.roadbook]);
      expect(shown.match(SOURCES)?.[0], slug).toBeUndefined();
    }
  });
});
