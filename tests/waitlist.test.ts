import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";

// A throwaway store so tests never touch real data.
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rr-test-"));
process.env.DATA_DIR = dir;

const { androidEntries, joinAndroid, joinWaitlist, removeFromWaitlist, waitlistCsv, waitlistEntries } = await import("@/lib/waitlist");
const { hitField, recentStats, recordHit } = await import("@/lib/stats");

afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

describe("waitlist", () => {
  it("keeps one entry per email and can remove it", async () => {
    await joinWaitlist("a@example.test", "Himalayan 450");
    await joinWaitlist("a@example.test");
    expect(await waitlistEntries()).toHaveLength(1);
    await removeFromWaitlist("a@example.test");
    expect(await waitlistEntries()).toHaveLength(0);
    await joinWaitlist("a@example.test");
    expect(await waitlistEntries()).toHaveLength(1);
  });
  it("counts Android interest apart and removes it with the account", async () => {
    await joinAndroid("b@example.test");
    await joinAndroid("b@example.test");
    expect(await androidEntries()).toHaveLength(1);
    expect((await waitlistEntries()).some((e) => e.email === "b@example.test")).toBe(false);
    await removeFromWaitlist("b@example.test");
    expect(await androidEntries()).toHaveLength(0);
  });
  it("does not let a bike name become a spreadsheet formula", () => {
    expect(waitlistCsv([{ email: "a@example.test", bike: '=HYPERLINK("x")', at: "2026-11-28" }])).toContain(`"'=HYPERLINK(""x"")"`);
  });
});

describe("counts", () => {
  it("counts known pages and taps only", async () => {
    expect(hitField("view", "/routes/lavasa")).toBe("view:/routes/lavasa");
    expect(hitField("maps", "lavasa")).toBe("maps:lavasa");
    expect(hitField("view", "/anything")).toBeNull();
    expect(hitField("maps", "nope")).toBeNull();
    expect(hitField("other", "/")).toBeNull();
    await recordHit("view:/");
    await recordHit("view:/");
    await recordHit("maps:lavasa");
    const [today] = await recentStats(1);
    expect(today.views).toBe(2);
    expect(today.mapsTaps).toBe(1);
  });
});
