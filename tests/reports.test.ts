import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it, vi } from "vitest";

// Use a throwaway store so tests never touch real reports.
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rr-test-"));
process.env.DATA_DIR = dir;

const { allReports, cleanNote, confirmReport, createReport, liveReports, LIFE_DAYS, moderateReport, placeOnRoute } = await import("@/lib/reports");
const { getRoute } = await import("@/lib/catalog");

const ROUTE = "kharadi-tamhini-ghat";
const line = getRoute(ROUTE)!.geo.line;
const base = { route: ROUTE, userId: "u1", kind: "animals" as const, km: 40, at: line[10] };

afterAll(() => {
  vi.useRealTimers();
  fs.rmSync(dir, { recursive: true, force: true });
});

describe("placing a report", () => {
  it("accepts a point on the road and a typed km", () => {
    const a = placeOnRoute(ROUTE, { at: line[50] });
    expect("km" in a && a.km).toBeGreaterThan(0);
    const b = placeOnRoute(ROUTE, { km: 12.34 });
    expect("km" in b && b.km).toBe(12.3);
  });
  it("rejects points far from the route, bad km and unknown routes", () => {
    expect(placeOnRoute(ROUTE, { at: [73.85, 19.5] })).toHaveProperty("error");
    expect(placeOnRoute(ROUTE, { km: 9999 })).toHaveProperty("error");
    expect(placeOnRoute(ROUTE, {})).toHaveProperty("error");
    expect(placeOnRoute("nope", { km: 1 })).toHaveProperty("error");
  });
  it("keeps notes short and on one line", () => {
    expect(cleanNote("  gravel\non   bend ")).toBe("gravel on bend");
    expect(cleanNote("x".repeat(500))).toHaveLength(140);
    expect(cleanNote("   ")).toBeUndefined();
  });
});

describe("report life cycle", () => {
  it("is hidden until approved, deduplicates retries, takes confirmations and expires", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-27T10:00:00Z"));

    const r = await createReport({ ...base, cid: "abcdefgh1" });
    const again = await createReport({ ...base, cid: "abcdefgh1" });
    expect(again.id).toBe(r.id);
    expect(await allReports(ROUTE)).toHaveLength(1);
    expect(await liveReports(ROUTE)).toHaveLength(0);
    expect(await confirmReport(ROUTE, r.id, "u2")).toBe("missing");

    await moderateReport(ROUTE, r.id, "approve");
    const live = await liveReports(ROUTE);
    expect(live).toHaveLength(1);
    expect(live[0]).not.toHaveProperty("userId");

    expect(await confirmReport(ROUTE, r.id, "u1")).toBe("own");
    vi.setSystemTime(new Date("2026-12-10T10:00:00Z"));
    expect(await confirmReport(ROUTE, r.id, "u2")).toBe("ok");
    expect(await confirmReport(ROUTE, r.id, "u2")).toBe("already");

    // Still up past the original expiry because of the confirmation...
    vi.setSystemTime(new Date("2026-12-25T10:00:00Z"));
    expect(await liveReports(ROUTE)).toHaveLength(1);
    // ...and gone once that runs out too.
    vi.setSystemTime(new Date(Date.parse("2026-12-10T10:00:00Z") + (LIFE_DAYS + 1) * 86400000));
    expect(await liveReports(ROUTE)).toHaveLength(0);
  });

  it("removes a rejected report from view", async () => {
    const r = await createReport({ ...base, cid: "abcdefgh2" });
    await moderateReport(ROUTE, r.id, "approve");
    await moderateReport(ROUTE, r.id, "reject");
    expect((await liveReports(ROUTE)).some((x) => x.id === r.id)).toBe(false);
  });
});
