import { cookies } from "next/headers";
import { isProd } from "./config";
import { sign, unsign } from "./crypto";
import { getUser, type User } from "./users";

const COOKIE = "sid";
const TTL = 30 * 24 * 3600;

export async function startSession(user: Pick<User, "id" | "sessionVersion">): Promise<void> {
  (await cookies()).set(COOKIE, sign({ u: user.id, v: user.sessionVersion ?? 0 }, TTL), {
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

/** False once a password change or "Log out everywhere" has moved the user past this cookie. */
export function sessionValid(payload: { v?: unknown }, user: Pick<User, "sessionVersion">): boolean {
  return (typeof payload.v === "number" ? payload.v : 0) === (user.sessionVersion ?? 0);
}

export async function currentUser(): Promise<User | null> {
  const p = unsign<{ u?: unknown; v?: unknown }>((await cookies()).get(COOKIE)?.value);
  if (typeof p?.u !== "string") return null;
  const user = await getUser(p.u);
  return user && sessionValid(p, user) ? user : null;
}
