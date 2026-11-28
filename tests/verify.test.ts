import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rr-test-"));
process.env.DATA_DIR = dir;

const { checkFix, checkpointsFor, MAX_AGE_DAYS } = await import("@/lib/checkpoints");
const { getRoute } = await import("@/lib/catalog");
const { getStamps, recordVisit } = await import("@/lib/stamps");

afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

const ROUTE = "kharadi-tamhini-ghat";
const points = checkpointsFor(getRoute(ROUTE)!);
const NOW = Date.parse("2026-11-28T06:00:00Z");
const [lon, lat] = points[0].at;
/** Metres north of the first checkpoint. */
const north = (m: number) => ({ lat: lat + m / 111_195, lon, accuracy: 10, recordedAt: NOW });

describe("distance rule", () => {
  it("has three checkpoints", () => {
    expect(points.map((p) => p.name)).toEqual(["Best stretch start", "Best stretch end", "Turn-back point"]);
  });
  it("accepts within 300 m of any checkpoint and refuses outside", () => {
    expect(checkFix(north(0), points, NOW).ok).toBe(true);
    expect(checkFix(north(295), points, NOW).ok).toBe(true);
    expect(checkFix(north(310), [points[0]], NOW).ok).toBe(false);
    for (const p of points) expect(checkFix({ ...north(0), lat: p.at[1], lon: p.at[0] }, points, NOW).ok).toBe(true);
    expect(checkFix({ ...north(0), lat: 18.9, lon: 73.85 }, points, NOW).ok).toBe(false);
    expect(checkFix({ ...north(0), lat: NaN }, points, NOW).ok).toBe(false);
  });
});

describe("accuracy rule", () => {
  it("refuses fixes worse than 100 m", () => {
    expect(checkFix({ ...north(0), accuracy: 100 }, points, NOW).ok).toBe(true);
    const bad = checkFix({ ...north(0), accuracy: 101 }, points, NOW);
    expect(!bad.ok && bad.error).toContain("Move to open sky and try again");
    expect(checkFix({ ...north(0), accuracy: -1 }, points, NOW).ok).toBe(false);
  });
});

describe("date window", () => {
  const at = (ms: number) => checkFix({ ...north(0), recordedAt: ms }, points, NOW).ok;
  it("accepts the last 14 days and nothing from the future", () => {
    expect(at(NOW - (MAX_AGE_DAYS * 86400000 - 1000))).toBe(true);
    expect(at(NOW - (MAX_AGE_DAYS * 86400000 + 1000))).toBe(false);
    expect(at(NOW + 60_000)).toBe(true); // phone clock slightly ahead
    expect(at(NOW + 3600_000)).toBe(false);
    expect(at(NaN)).toBe(false);
  });
});

describe("daily limit", () => {
  const visit = { route: ROUTE, lat, lon, accuracy: 10, checkpoint: "Best stretch start" };
  it("counts one verified check-in per rider per route per day", async () => {
    expect((await recordVisit("u1", { ...visit, recordedAt: NOW })).already).toBe(false);
    const again = await recordVisit("u1", { ...visit, recordedAt: NOW + 3600_000 });
    expect(again.already).toBe(true);
    expect(again.stamp.count).toBe(1);
    // An older day arriving late from the offline queue moves the first date back.
    const older = await recordVisit("u1", { ...visit, recordedAt: NOW - 2 * 86400000 });
    expect(older.stamp).toEqual({ first: "2026-11-26", last: "2026-11-28", count: 2 });
    expect((await recordVisit("u2", { ...visit, recordedAt: NOW })).already).toBe(false);
    expect((await getStamps("u1"))[ROUTE].count).toBe(2);
  });
  it("holds when two requests arrive together", async () => {
    const both = await Promise.all([0, 1].map(() => recordVisit("u3", { ...visit, recordedAt: NOW })));
    expect(both.filter((r) => !r.already)).toHaveLength(1);
    expect((await getStamps("u3"))[ROUTE].count).toBe(1);
  });
});
