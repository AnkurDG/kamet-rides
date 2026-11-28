import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { isReportKind, reportLabel } from "@/lib/reportKinds";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rr-test-"));
process.env.DATA_DIR = dir;

const { checkCode, issueCode } = await import("@/lib/codes");
const { overEmailLimit } = await import("@/lib/http");
const { sessionValid } = await import("@/lib/session");
const { store } = await import("@/lib/store");
const { allReports, confirmReport, createReport, moderateReport } = await import("@/lib/reports");
const { allCheckins, saveCheckin } = await import("@/lib/checkins");

afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

describe("report kinds", () => {
  it("rejects inherited keys and labels unknown kinds safely", () => {
    expect(isReportKind("animals")).toBe(true);
    for (const k of ["toString", "constructor", "__proto__", 1, null]) expect(isReportKind(k)).toBe(false);
    expect(reportLabel("toString")).toBe("Other hazard");
  });
});

describe("rate limits", () => {
  it("does not let one address lock another rider out", async () => {
    const code = await issueCode("a@example.test");
    for (let i = 0; i < 20; i++) await checkCode("a@example.test", "000000x", "6.6.6.6");
    expect(await checkCode("a@example.test", code, "6.6.6.6")).toBe("locked");
    expect(await checkCode("a@example.test", code, "1.1.1.1")).toBe("ok");
  });
  it("still caps one email across many addresses", async () => {
    let blocked = false;
    for (let i = 0; i < 12; i++) blocked = await overEmailLimit("t", "b@example.test", `ip${i}`, 8, 10, 60);
    expect(blocked).toBe(true);
  });
});

describe("sessions", () => {
  it("drops cookies older than the user's session version", () => {
    expect(sessionValid({}, {})).toBe(true);
    expect(sessionValid({ v: 0 }, { sessionVersion: 1 })).toBe(false);
    expect(sessionValid({ v: 1 }, { sessionVersion: 1 })).toBe(true);
  });
});

describe("no lost writes", () => {
  it("keeps every report, confirmation and check-in made at the same moment", async () => {
    const route = "lavasa";
    const base = { route, kind: "animals" as const, km: 1, at: [73.7, 18.5] as [number, number] };
    const made = await Promise.all(["a", "b", "c", "d"].map((u) => createReport({ ...base, userId: u, cid: "cid-00000001" })));
    expect(await allReports(route)).toHaveLength(4);
    await moderateReport(route, made[0].id, "approve");
    await Promise.all(["x", "y", "z"].map((u) => confirmReport(route, made[0].id, u)));
    expect((await allReports(route)).find((r) => r.id === made[0].id)!.confirms.sort()).toEqual(["x", "y", "z"]);
    await Promise.all(["a", "b", "c"].map((userId) => saveCheckin({ route, userId, rodeOn: "2026-11-27", road: "good", again: true })));
    expect(await allCheckins(route)).toHaveLength(3);
  });
  it("counts up with an expiry", async () => {
    expect(await store().incr("n", 60)).toBe(1);
    expect(await store().incr("n", 60)).toBe(2);
  });
});
