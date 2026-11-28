import { LIMITS } from "./config";
import { hmac, safeEqual, sixDigitCode } from "./crypto";
import { overEmailLimit } from "./http";
import { store } from "./store";

const TTL = 600;

/** Creates a fresh code for this email, replacing any earlier one. */
export async function issueCode(email: string): Promise<string> {
  const code = sixDigitCode();
  await store().set(`code:${email}`, hmac(`${email}:${code}`), TTL);
  return code;
}

export type CodeCheck = "ok" | "wrong" | "expired" | "locked";

/** Checks and, on success, uses up the code. */
export async function checkCode(email: string, code: unknown, ip: string): Promise<CodeCheck> {
  if (await overEmailLimit("code-check", email, ip, LIMITS.codeChecksPerEmailIp10Min, LIMITS.codeChecksPerEmail10Min, 600)) return "locked";
  const stored = await store().get<string>(`code:${email}`);
  if (!stored) return "expired";
  if (typeof code !== "string" || !/^\d{6}$/.test(code.trim())) return "wrong";
  if (!safeEqual(stored, hmac(`${email}:${code.trim()}`))) return "wrong";
  await store().del(`code:${email}`);
  return "ok";
}
