import { memberEmails } from "./config";
import { randomId } from "./crypto";
import { store } from "./store";

export interface User {
  id: string;
  email: string;
  name?: string;
  passwordHash?: string;
  googleSub?: string;
  /** Sessions carrying an older number are signed out. */
  sessionVersion?: number;
  /** Set by payments later. */
  member?: boolean;
  waitlist?: { at: string; bike?: string };
  createdAt: string;
}

export type PublicUser = Pick<User, "id" | "email" | "name"> & { member: boolean; hasPassword: boolean; onWaitlist: boolean };

export function normalizeEmail(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const e = raw.trim().toLowerCase();
  return e.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? e : null;
}

export async function getUser(id: string): Promise<User | null> {
  return store().get<User>(`user:${id}`);
}

export async function getUserByEmail(email: string): Promise<User | null> {
  const id = await store().get<string>(`user-email:${email}`);
  return id ? getUser(id) : null;
}

export async function saveUser(u: User): Promise<void> {
  await store().set(`user:${u.id}`, u);
}

/** Finds the account for a verified email, creating it if needed. */
export async function findOrCreateUser(email: string, extra: Partial<User> = {}): Promise<User> {
  const existing = await getUserByEmail(email);
  if (existing) return existing;
  const user: User = { id: randomId(), email, createdAt: new Date().toISOString(), ...extra };
  await saveUser(user);
  if (await store().setIfAbsent(`user-email:${email}`, user.id)) return user;
  // Another request created the account at the same moment; use that one.
  return (await getUserByEmail(email)) ?? user;
}

export function isMember(u: User | null): boolean {
  return Boolean(u && (u.member || memberEmails().has(u.email)));
}

export function toPublic(u: User): PublicUser {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    member: isMember(u),
    hasPassword: Boolean(u.passwordHash),
    onWaitlist: Boolean(u.waitlist),
  };
}
