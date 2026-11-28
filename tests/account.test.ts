import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rr-test-"));
process.env.DATA_DIR = dir;

const { deleteAccount } = await import("@/lib/account");
const { allReports, createReport, moderateReport } = await import("@/lib/reports");
const { allCheckins, saveCheckin } = await import("@/lib/checkins");
const { findOrCreateUser, getUser, getUserByEmail } = await import("@/lib/users");
const { store } = await import("@/lib/store");
const { getStamps, recordVisit } = await import("@/lib/stamps");

afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

describe("account deletion", () => {
  it("removes the rider, their rides and pending reports, and keeps published hazards without the id", async () => {
    const route = "lavasa";
    const user = await findOrCreateUser("gone@example.test");
    const base = { route, userId: user.id, kind: "animals" as const, km: 1, at: [73.7, 18.5] as [number, number] };
    const live = await createReport({ ...base, cid: "cid-00000001" });
    await moderateReport(route, live.id, "approve");
    await createReport({ ...base, cid: "cid-00000002" });
    await saveCheckin({ route, userId: user.id, rodeOn: "2026-11-27", road: "good", again: true });
    await recordVisit(user.id, { route, lat: 18.5, lon: 73.7, accuracy: 10, recordedAt: Date.now(), checkpoint: "Turn-back point" });
    await store().push("waitlist", { email: user.email, at: "now" });

    await deleteAccount(user);

    expect(await getUser(user.id)).toBeNull();
    expect(await getUserByEmail("gone@example.test")).toBeNull();
    expect(await allCheckins(route)).toHaveLength(0);
    expect(await getStamps(user.id)).toEqual({});
    expect(await store().hgetall(`visits:${user.id}`)).toEqual({});
    const reports = await allReports(route);
    expect(reports).toHaveLength(1);
    expect(reports[0].userId).toBe("");
    expect(await store().list("waitlist", 10)).toHaveLength(0);
  });
});
