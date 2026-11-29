import { afterEach, describe, expect, it, vi } from "vitest";
import { emailLoginOn } from "@/lib/config";

describe("email sign-in switch", () => {
  afterEach(() => vi.unstubAllEnvs());

  function env(google: boolean, flag: string) {
    vi.stubEnv("GOOGLE_CLIENT_ID", google ? "id" : "");
    vi.stubEnv("GOOGLE_CLIENT_SECRET", google ? "secret" : "");
    vi.stubEnv("EMAIL_LOGIN", flag);
  }

  it("stays on when Google is not set up", () => {
    env(false, "");
    expect(emailLoginOn()).toBe(true);
  });

  it("is off when Google is set up, until switched on", () => {
    env(true, "");
    expect(emailLoginOn()).toBe(false);
    env(true, "on");
    expect(emailLoginOn()).toBe(true);
  });
});
