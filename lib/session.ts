import { cookies } from "next/headers";
import { isProd } from "./config";
import { sign, unsign } from "./crypto";
import { getUser, type User } from "./users";

const COOKIE = "sid";
const TTL = 30 * 24 * 3600;

export async function startSession(userId: string): Promise<void> {
  (await cookies()).set(COOKIE, sign({ u: userId }, TTL), {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/",
    maxAge: TTL,
  });
}

export async function endSession(): Promise<void> {
  (await cookies()).delete(COOKIE);
}

export async function currentUser(): Promise<User | null> {
  const p = unsign<{ u?: unknown }>((await cookies()).get(COOKIE)?.value);
  return typeof p?.u === "string" ? getUser(p.u) : null;
}
