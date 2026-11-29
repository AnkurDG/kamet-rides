import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import AccountActions from "@/components/AccountActions";
import DeleteAccount from "@/components/DeleteAccount";
import { riddenRoutes } from "@/lib/catalog";
import { adminEmails, emailLoginOn } from "@/lib/config";
import { currentUser } from "@/lib/session";
import { isMember } from "@/lib/users";

export const metadata: Metadata = { title: "Account" };

export default async function AccountPage() {
  const user = await currentUser();
  if (!user) redirect("/login?next=/account");
  const member = isMember(user);
  return (
    <main style={{ maxWidth: 640 }}>
      <h1>Your account</h1>
      <p className="dim" style={{ marginTop: 6 }}>
        {user.name ? `${user.name} · ` : ""}
        {user.email}
      </p>

      <section className="card">
        <h2>Passport</h2>
        <p className="dim">Your stamps and the season challenge.</p>
        <Link className="btn main" href="/passport" style={{ marginTop: 10 }}>
          Open passport
        </Link>
      </section>

      <section className="card">
        <h2>Season pass</h2>
        {member ? (
          <p>
            <span className="tag">Member</span> Road books, GPS, GPX and offline maps are unlocked.
          </p>
        ) : (
          <>
            <p>Free account. Season pass, coming soon: it unlocks offline road books, GPS and GPX.</p>
            <AccountActions waitlisted={Boolean(user.waitlist)} bike={user.waitlist?.bike} />
          </>
        )}
      </section>

      <section className="card">
        <h2>Routes</h2>
        <ul>
          {riddenRoutes().map((r) => (
            <li key={r.slug}>
              <Link href={`/routes/${r.slug}`}>{r.title}</Link>
            </li>
          ))}
        </ul>
        {member && <p className="dim" style={{ marginTop: 8 }}>Open a route and tap “Save for offline” before your ride.</p>}
      </section>

      {adminEmails().has(user.email) && (
        <section className="card">
          <h2>Admin</h2>
          <p style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <Link className="btn" href="/admin/numbers">Waitlist and numbers</Link>
            <Link className="btn" href="/admin/reports">Review hazards and tips</Link>
          </p>
        </section>
      )}

      <section className="card">
        <h2>Sign-in</h2>
        <p className="dim">
          {user.googleSub ? "Google is linked. " : ""}
          {emailLoginOn()
            ? `${user.passwordHash ? "Password set. " : "No password set. "}You can always log in with an email code${user.passwordHash ? "" : ", and set a password there"}.`
            : "Log in with Google using this email."}
        </p>
        <AccountActions logoutOnly />
      </section>

      <section className="card">
        <h2>Delete account</h2>
        <p className="dim">
          Removes your account, ride logs, stamps and reports still waiting for review. Hazard reports already published stay up, without your
          name.
        </p>
        <DeleteAccount />
      </section>
    </main>
  );
}
