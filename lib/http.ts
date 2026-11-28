import { NextResponse } from "next/server";
import { store } from "./store";

export function clientIp(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
}

/** Rejects cross-site form posts. Browsers always send Origin on POST. */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host === req.headers.get("host");
  } catch {
    return false;
  }
}

/** True when the caller is over the limit. */
export async function overLimit(key: string, max: number, windowSec: number): Promise<boolean> {
  return (await store().incr(`rl:${key}`, windowSec)) > max;
}

/** Tight limit per email and IP first, then the per-email backstop. */
export async function overEmailLimit(
  name: string,
  email: string,
  ip: string,
  perIpMax: number,
  perEmailMax: number,
  windowSec: number,
): Promise<boolean> {
  // A caller already over the tight limit does not count against the email's backstop.
  if (await overLimit(`${name}:${email}:${ip}`, perIpMax, windowSec)) return true;
  return overLimit(`${name}:${email}`, perEmailMax, windowSec);
}

export function fail(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function readJson(req: Request): Promise<Record<string, unknown>> {
  try {
    const b = (await req.json()) as unknown;
    return b && typeof b === "object" ? (b as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}
