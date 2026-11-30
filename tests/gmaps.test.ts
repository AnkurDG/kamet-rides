import { describe, expect, it } from "vitest";
import { getRoute, riddenRoutes } from "@/lib/catalog";
import { cumulativeKm, snapToLine } from "@/lib/geo";
import { MAX_WAYPOINTS, mapsUrl, routeMapsUrl, routeWaypoints, VIA } from "@/lib/gmaps";
import config from "@/scripts/routes.config.json";

describe("Google Maps link", () => {
  it("builds a two-wheeler route preview URL with lat,lon waypoints", () => {
    const u = new URL(mapsUrl([73.37, 18.4], [[73.6, 18.52], [73.5, 18.45]]));
    expect(u.origin + u.pathname).toBe("https://www.google.com/maps/dir/");
    expect(Object.fromEntries(u.searchParams)).toEqual({
      api: "1",
      destination: "18.40000,73.37000",
      waypoints: "18.52000,73.60000|18.45000,73.50000",
      travelmode: "two-wheeler",
    });
  });
  it("leaves out waypoints when there are none and never sends more than three", () => {
    expect(mapsUrl([3, 4], [])).not.toContain("waypoints");
    const many = mapsUrl([3, 4], [[1, 1], [2, 2], [3, 3], [4, 4]]);
    expect(new URL(many).searchParams.get("waypoints")!.split("|")).toHaveLength(MAX_WAYPOINTS);
  });
  it("gives each ridden route up to three waypoints in riding order, with the best-stretch start", () => {
    for (const meta of riddenRoutes()) {
      const route = getRoute(meta.slug)!;
      const cum = cumulativeKm(route.geo.line, route.kmOneWay);
      const kms = routeWaypoints(route).map((p) => snapToLine(p, route.geo.line, cum).alongKm);
      expect(kms.length).toBeGreaterThanOrEqual(1);
      expect(kms.length).toBeLessThanOrEqual(MAX_WAYPOINTS);
      expect(kms).toEqual([...kms].sort((a, b) => a - b));
      expect(kms.some((k) => Math.abs(k - route.highlight.fromKm) < 0.5)).toBe(true);
      expect(routeMapsUrl(route)).toContain("travelmode=two-wheeler");
      expect(routeMapsUrl(route)).not.toContain("origin=");
      expect(routeMapsUrl(route)).not.toContain("dir_action");
    }
  });
  it("keeps the via table in step with the route build config", () => {
    // Routes in the config are in research rank order, which is the catalogue order for the Pune five.
    expect(riddenRoutes().map((r) => VIA[r.slug])).toEqual(config.routes.slice(0, 5).map((r) => r.via));
  });
});
