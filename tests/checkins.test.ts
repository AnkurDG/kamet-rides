import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { agoText, todayIst } from "@/lib/roadStates";

// Use a throwaway store so tests never touch real data.
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rr-test-"));
process.env.DATA_DIR = dir;

const { allCheckins, moderateTip, routeSummary, saveCheckin, summarize, summaryLine, validRideDate } = await import("@/lib/checkins");

afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

const ROUTE = "kharadi-tamhini-ghat";
const NOW = Date.parse("2026-11-27T06:00:00Z");
const day = (back: number) => todayIst(NOW - back * 86400000);
const entry = (userId: string, back: number, road: "good" | "patchy" | "bad", again = true) => ({
  id: userId,
  userId,
  route: ROUTE,
  rodeOn: day(back),
  road,
  again,
  updatedAt: "",
});

describe("ride dates", () => {
  it("uses the India date and limits how far back a ride can be logged", () => {
    expect(todayIst(Date.parse("2026-11-27T20:00:00Z"))).toBe("2026-11-28");
    expect(validRideDate(day(0), NOW)).toBe(true);
    expect(validRideDate(day(14), NOW)).toBe(true);
    expect(validRideDate(day(15), NOW)).toBe(false);
    expect(validRideDate(day(-1), NOW)).toBe(false);
    expect(validRideDate("2026-11-31", NOW)).toBe(false);
    expect(validRideDate("yesterday", NOW)).toBe(false);
    expect(agoText(day(1), NOW)).toBe("yesterday");
  });
});

describe("summary", () => {
  it("quotes road condition only from recent rides, and ties go to the worse one", () => {
    const s = summarize([entry("a", 2, "good"), entry("b", 3, "bad", false), entry("c", 90, "patchy")], NOW);
    expect(s.road).toBe("bad");
    expect(s.recent).toBe(2);
    expect(s.riders).toBe(3);
    expect(s.again).toBe(2);
    expect(summaryLine(s, (d) => agoText(d, NOW))).toBe("Road: bad · last ridden 2 days ago · 2 of 3 would ride again");
  });
  it("says there is no recent update when all rides are old, and nothing when there are none", () => {
    const s = summarize([entry("a", 90, "good")], NOW);
    expect(s.road).toBeNull();
    expect(summaryLine(s, (d) => agoText(d, NOW))).toContain("No recent road update");
    expect(summaryLine(summarize([], NOW), String)).toBeNull();
  });
});

describe("saving", () => {
  const base = { route: ROUTE, userId: "u1", again: true };
  const today = todayIst();
  const earlier = todayIst(Date.now() - 3 * 86400000);

  it("keeps one check-in per rider, ignores older late arrivals and hides tips until approved", async () => {
    const first = await saveCheckin({ ...base, rodeOn: earlier, road: "good", tip: "Start early" });
    expect(first.tipStatus).toBe("pending");
    expect((await routeSummary(ROUTE)).tips).toHaveLength(0);
    await moderateTip(ROUTE, first.id, "approve");
    expect((await routeSummary(ROUTE)).tips[0].tip).toBe("Start early");

    // A newer ride without a tip keeps the approved tip.
    await saveCheckin({ ...base, rodeOn: today, road: "patchy" });
    // An older ride sent late does not overwrite it.
    await saveCheckin({ ...base, rodeOn: earlier, road: "bad" });
    const list = await allCheckins(ROUTE);
    expect(list).toHaveLength(1);
    expect(list[0].road).toBe("patchy");
    expect(list[0].days).toEqual([earlier, today]);
    expect((await routeSummary(ROUTE)).tips).toHaveLength(1);

    // A changed tip goes back to review.
    await saveCheckin({ ...base, rodeOn: today, road: "patchy", tip: "Fill fuel first" });
    expect((await routeSummary(ROUTE)).tips).toHaveLength(0);
  });
});
