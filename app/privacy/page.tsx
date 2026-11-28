import type { Metadata } from "next";
import { CONTACT_EMAIL, SITE_NAME } from "@/lib/site";

export const metadata: Metadata = { title: "Privacy" };

// Draft. Have it reviewed before launch.
export default function Privacy() {
  return (
    <main style={{ maxWidth: 700 }}>
      <h1>Privacy</h1>
      <p className="dim" style={{ marginTop: 6 }}>Draft, not yet reviewed.</p>
      <section className="card">
        <p>
          {SITE_NAME} stores your email address, your name if you sign in with Google, a hashed password if you set one, and the bike you
          enter for the waitlist. We use them to run your account and to email you about membership.
        </p>
        <p>
          GPS location is used only inside your browser to show where you are on a route. It is not sent to us. Routes you save for
          offline stay on your phone and are removed when you log out.
        </p>
        <p>
          If you report a hazard or log a ride, we store what you sent and your account. Others see the report, the road condition counts
          and your tip, not who you are.
        </p>
        <p>We do not sell your data. To delete your account, email {CONTACT_EMAIL || "us"}.</p>
      </section>
    </main>
  );
}
