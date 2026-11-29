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
          enter for the waitlist. We use them to run your account and to email you about the season pass. Your IP address is kept for a
          short time to limit abuse.
        </p>
        <p>
          The GPS that shows where you are on a route runs inside your browser and is not sent to us. Your location is sent to us only
          when you report a hazard from where you are, or tap “Check in here”. It is then stored with that report or check-in.
        </p>
        <p>
          If you report a hazard or log a ride, we store what you sent and your account. Others see the report, the road condition counts
          and your tip, not who you are.
        </p>
        <p>Routes you save for offline stay on your phone and are removed when you log out.</p>
        <p>
          You can join the waitlist without an account. We store the email and bike you type, only to tell you about the season pass. If you ask about the Android voice alert, we store your email only to tell you about that.
          To be removed, write to us.
        </p>
        <p>
          We count page views and taps on the Google Maps button as daily totals. The counts use no cookies and are not linked to you.
        </p>
        <p>“Ride it in Google Maps” opens Google Maps, which has its own privacy policy.</p>
        <p>
          We do not sell your data. You can delete your account on your account page. That removes your account, ride logs, stamps,
          check-in locations and reports waiting for review. Published hazard reports stay up, without your account.
        </p>
        {CONTACT_EMAIL && (
          <p>
            Questions: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
          </p>
        )}
      </section>
    </main>
  );
}
