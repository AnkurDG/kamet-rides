// Server-only. The season pass waitlist. Joining needs only an email address.
import { store } from "./store";

export interface WaitlistEntry {
  email: string;
  bike?: string;
  at: string;
}

const LIST = "waitlist";
const seen = (email: string) => `waitlist-email:${email}`;

export async function waitlistEntries(): Promise<WaitlistEntry[]> {
  return store().list<WaitlistEntry>(LIST, 100_000);
}

/** Adds the email once. Joining again changes nothing. */
export async function joinWaitlist(email: string, bike?: string): Promise<void> {
  if (!(await store().setIfAbsent(seen(email), 1))) return;
  await store().push(LIST, { email, bike, at: new Date().toISOString() });
}

const ANDROID = "android-interest";
const seenAndroid = (email: string) => `android-email:${email}`;

/** Riders who asked about the Android voice alert. Kept apart so the two demands can be counted. */
export async function androidEntries(): Promise<WaitlistEntry[]> {
  return store().list<WaitlistEntry>(ANDROID, 100_000);
}

export async function joinAndroid(email: string): Promise<void> {
  if (!(await store().setIfAbsent(seenAndroid(email), 1))) return;
  await store().push(ANDROID, { email, at: new Date().toISOString() });
}

export async function removeFromWaitlist(email: string): Promise<void> {
  for (const entry of await androidEntries()) {
    if (entry.email === email) await store().listRemove(ANDROID, entry);
  }
  await store().del(seenAndroid(email));
  for (const entry of await waitlistEntries()) {
    if (entry.email === email) await store().listRemove(LIST, entry);
  }
  await store().del(seen(email));
}

/** One CSV cell. A leading =, +, - or @ would run as a formula in a spreadsheet, so it is defused. */
const cell = (v: string) => `"${(/^[=+\-@\t\r]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;

export function waitlistCsv(entries: WaitlistEntry[]): string {
  return [["email", "bike", "joined"], ...entries.map((e) => [e.email, e.bike ?? "", e.at])].map((r) => r.map(cell).join(",")).join("\r\n");
}
