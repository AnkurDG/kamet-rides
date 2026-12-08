import { describe, expect, it } from "vitest";
import { openRoutes } from "@/lib/catalog";
import { SEASON, seasonProgress } from "@/lib/season";

const stamps = (n: number, first = "2026-12-01") => Object.fromEntries(SEASON.routes.slice(0, n).map((r) => [r, { first }]));

describe("season challenge", () => {
  it("covers the five Pune routes, all open", () => {
    expect([...SEASON.routes].sort()).toEqual(["kharadi-tamhini-ghat", "lavasa", "mahabaleshwar", "malshej-ghat", "varandha-ghat"]);
    const open = openRoutes().map((r) => r.slug);
    for (const r of SEASON.routes) expect(open).toContain(r);
  });
  it("counts verified stamps up to the last day, and completes at five", () => {
    expect(seasonProgress({})).toEqual({ done: 0, total: 5, complete: false });
    expect(seasonProgress(stamps(3)).done).toBe(3);
    expect(seasonProgress(stamps(5, "2027-03-31")).complete).toBe(true);
    expect(seasonProgress(stamps(5, "2027-04-01")).done).toBe(0);
    expect(seasonProgress({ "alibaug-murud": { first: "2026-12-01" } }).done).toBe(0);
  });
});
