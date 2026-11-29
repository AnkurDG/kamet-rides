import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { adminEmails } from "@/lib/config";
import { currentUser } from "@/lib/session";
import { recentStats } from "@/lib/stats";
import { androidEntries, waitlistEntries } from "@/lib/waitlist";

export const metadata: Metadata = { title: "Numbers", robots: { index: false } };

export default async function Numbers() {
  const user = await currentUser();
  if (!user || !adminEmails().has(user.email)) notFound();
  const [list, days, android] = await Promise.all([waitlistEntries(), recentStats(14), androidEntries()]);
  const totals: Record<string, number> = {};
  for (const d of days) for (const [k, v] of Object.entries(d.counts)) totals[k] = (totals[k] ?? 0) + Number(v);
  const cellStyle = { padding: "4px 10px 4px 0", textAlign: "left" as const };

  return (
    <main style={{ maxWidth: 640 }}>
      <h1>Numbers</h1>
      <p style={{ marginTop: 8 }}>
        <Link href="/admin/reports">Review hazards and tips</Link>
      </p>

      <section className="card">
        <h2>Waitlist ({list.length})</h2>
        <a className="btn" href="/api/admin/waitlist">Download CSV</a>
        {list.length > 0 && (
          <ul className="small" style={{ marginTop: 10 }}>
            {list.slice(0, 50).map((e) => (
              <li key={e.email}>
                {e.email}
                {e.bike ? ` · ${e.bike}` : ""} <span className="dim">· {e.at.slice(0, 10)}</span>
              </li>
            ))}
          </ul>
        )}
        {list.length > 50 && <p className="dim small">Newest 50 shown. The CSV has all of them.</p>}
      </section>

      <section className="card">
        <h2>Android voice alert ({android.length})</h2>
        {android.length ? (
          <ul className="small">
            {android.slice(0, 50).map((e) => (
              <li key={e.email}>
                {e.email} <span className="dim">· {e.at.slice(0, 10)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="dim">Nobody has asked yet.</p>
        )}
      </section>

      <section className="card">
        <h2>Last 14 days</h2>
        <table>
          <thead>
            <tr>
              <th style={cellStyle}>Day</th>
              <th style={cellStyle}>Page views</th>
              <th style={cellStyle}>Google Maps taps</th>
            </tr>
          </thead>
          <tbody>
            {days.map((d) => (
              <tr key={d.day}>
                <td style={cellStyle}>{d.day}</td>
                <td style={cellStyle}>{d.views}</td>
                <td style={cellStyle}>{d.mapsTaps}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="dim small" style={{ marginTop: 8 }}>
          Page views, not people: one rider opening three pages counts three.
        </p>
      </section>

      <section className="card">
        <h2>By page, last 14 days</h2>
        {Object.keys(totals).length ? (
          <ul className="small">
            {Object.entries(totals)
              .sort((a, b) => b[1] - a[1])
              .map(([k, v]) => (
                <li key={k}>
                  {k.startsWith("maps:") ? `Google Maps tap, ${k.slice(5)}` : k.slice(5)}: {v}
                </li>
              ))}
          </ul>
        ) : (
          <p className="dim">Nothing counted yet.</p>
        )}
      </section>
    </main>
  );
}
