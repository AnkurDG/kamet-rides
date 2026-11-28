// Server-only. Deleting an account removes everything that points back to the rider.
import { listRoutes } from "./catalog";
import { forgetRider } from "./reports";
import { stampsKey, visitsKey } from "./stamps";
import { store } from "./store";
import type { User } from "./users";

export async function deleteAccount(user: User): Promise<void> {
  const db = store();
  for (const { slug } of listRoutes()) await db.hdel(`checkins:${slug}`, user.id);
  await forgetRider(user.id);
  await db.del(visitsKey(user.id));
  await db.del(stampsKey(user.id));
  for (const entry of await db.list<{ email?: string }>("waitlist", 100_000)) {
    if (entry.email === user.email) await db.listRemove("waitlist", entry);
  }
  await db.del(`code:${user.email}`);
  // The account goes last, so a failure above can be retried while still signed in.
  await db.del(`user-email:${user.email}`);
  await db.del(`user:${user.id}`);
}
