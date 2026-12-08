import { describe, expect, it } from "vitest";
import { hashPassword, sign, unsign, verifyPassword } from "@/lib/crypto";
import { cumulativeKm, snapToLine, type LonLat } from "@/lib/geo";
import { normalizeEmail } from "@/lib/users";
import data from "@/data/routes/tamhini.json";

describe("passwords", () => {
  it("accepts the right password and rejects others", () => {
    const h = hashPassword("ghat-rider-123");
    expect(verifyPassword("ghat-rider-123", h)).toBe(true);
    expect(verifyPassword("ghat-rider-124", h)).toBe(false);
    expect(verifyPassword("anything", undefined)).toBe(false);
  });
});

describe("signed sessions", () => {
  it("round-trips and rejects tampering", () => {
    const t = sign({ u: "abc" }, 60);
    expect(unsign<{ u: string }>(t)?.u).toBe("abc");
    const [body, sig] = t.split(".");
    const forged = Buffer.from(JSON.stringify({ u: "admin", exp: 9e9 })).toString("base64url");
    expect(unsign(`${forged}.${sig}`)).toBeNull();
    const flipped = (sig[0] === "A" ? "B" : "A") + sig.slice(1);
    expect(unsign(`${body}.${flipped}`)).toBeNull();
  });
  it("rejects expired tokens", () => {
    expect(unsign(sign({ u: "abc" }, -10))).toBeNull();
  });
});

describe("emails", () => {
  it("normalises and validates", () => {
    expect(normalizeEmail("  Rider@Example.COM ")).toBe("rider@example.com");
    expect(normalizeEmail("not-an-email")).toBeNull();
    expect(normalizeEmail(42)).toBeNull();
  });
});

describe("route catalogue", () => {
  it("opens every mapped route and marks only the founder's rides as ridden by us", async () => {
    const { openRoutes, getOpenRoute, listRoutes } = await import("@/lib/catalog");
    expect(openRoutes()).toHaveLength(listRoutes().length);
    expect(getOpenRoute("alibaug-murud")).not.toBeNull();
    expect(getOpenRoute("not-a-route")).toBeNull();
    expect(listRoutes().filter((r) => r.riddenByUs).map((r) => r.slug).sort()).toEqual(["kharadi-tamhini-ghat", "lavasa", "mahabaleshwar"]);
  });
  it("has 10 routes, each with a 10-15 km best stretch inside the route", async () => {
    const { listRoutes, getRoute } = await import("@/lib/catalog");
    const routes = listRoutes();
    expect(routes).toHaveLength(10);
    for (const r of routes) {
      const len = r.highlight.toKm - r.highlight.fromKm;
      // Lengths are rounded to 0.1 km, so allow that much.
      expect(len).toBeGreaterThanOrEqual(9.9);
      expect(len).toBeLessThanOrEqual(15.1);
      expect(r.highlight.toKm).toBeLessThanOrEqual(r.kmOneWay);
      const full = getRoute(r.slug)!;
      expect(full.geo.line.length).toBeGreaterThan(50);
      expect(full.roadbook.villages.length).toBeGreaterThan(5);
    }
  });
});

describe("GPS snapping", () => {
  const line = data.geo.line as LonLat[];
  const cum = cumulativeKm(line, data.kmOneWay);
  it("puts the start at 0 km and the end at the route length", () => {
    expect(snapToLine(line[0], line, cum).alongKm).toBeCloseTo(0, 1);
    expect(snapToLine(line[line.length - 1], line, cum).alongKm).toBeCloseTo(data.kmOneWay, 1);
  });
  it("places Paud about 30 km from Shaniwar Wada, on the road", () => {
    const s = snapToLine([73.61551, 18.52427], line, cum);
    expect(s.offKm).toBeLessThan(0.5);
    expect(s.alongKm).toBeGreaterThan(22);
    expect(s.alongKm).toBeLessThan(38);
  });
  it("flags a point far from the route", () => {
    expect(snapToLine([73.85, 18.9], line, cum).offKm).toBeGreaterThan(10);
  });
});
