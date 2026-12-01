import { describe, expect, it } from "vitest";
import { riddenRoutes } from "@/lib/catalog";
import { monthOf, seasonFor } from "@/lib/rideMonths";

describe("riding months", () => {
  it("covers every ridden route", () => {
    for (const r of riddenRoutes()) expect(seasonFor(r.slug, 1)).not.toBeNull();
  });
  it("says good, check or off season by month", () => {
    expect(seasonFor("varandha-ghat", 12)?.status).toBe("good");
    expect(seasonFor("varandha-ghat", 7)?.status).toBe("check");
    expect(seasonFor("varandha-ghat", 5)?.status).toBe("off");
    expect(seasonFor("lavasa", 7)?.status).toBe("good");
    expect(seasonFor("alibaug-murud", 1)).toBeNull();
  });
  it("reads the month from an India date", () => {
    expect(monthOf("2026-12-01")).toBe(12);
  });
});
