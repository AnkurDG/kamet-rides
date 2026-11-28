import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ModerateButtons from "@/components/ModerateButtons";
import { listRoutes } from "@/lib/catalog";
import { tipsForModeration, type Checkin } from "@/lib/checkins";
import { adminEmails } from "@/lib/config";
import { reportLabel } from "@/lib/reportKinds";
import { reportsForModeration, type Report } from "@/lib/reports";
import { currentUser } from "@/lib/session";

export const metadata: Metadata = { title: "Review reports", robots: { index: false } };

export default async function AdminReports() {
  const user = await currentUser();
  // Not found rather than "forbidden", so the page does not advertise itself.
  if (!user || !adminEmails().has(user.email)) notFound();
  const { pending, live } = await reportsForModeration();
  const tips = await tipsForModeration();
  const titles = Object.fromEntries(listRoutes().map((r) => [r.slug, r.title]));

  const item = (r: Report, buttons: React.ReactNode) => (
    <section className="card" key={r.id}>
      <h3>
        {reportLabel(r.kind)} · km {r.km.toFixed(1)}
      </h3>
      <p className="dim">
        <Link href={`/routes/${r.route}`}>{titles[r.route] ?? r.route}</Link> · {new Date(r.createdAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}
      </p>
      {r.note && <p style={{ marginTop: 6 }}>{r.note}</p>}
      <p className="small dim" style={{ marginTop: 6 }}>
        <a href={`https://www.openstreetmap.org/?mlat=${r.at[1]}&mlon=${r.at[0]}#map=16/${r.at[1]}/${r.at[0]}`} target="_blank" rel="noopener noreferrer">
          See the spot on OpenStreetMap
        </a>
        {r.confirms.length > 0 && ` · ${r.confirms.length} confirmations`}
      </p>
      {buttons}
    </section>
  );

  const tipItem = (c: Checkin, actions: ("approve" | "reject")[]) => (
    <section className="card" key={c.id}>
      <p>{c.tip}</p>
      <p className="dim" style={{ marginTop: 6 }}>
        <Link href={`/routes/${c.route}`}>{titles[c.route] ?? c.route}</Link> · ridden {c.tipOn ?? c.rodeOn}
      </p>
      <ModerateButtons route={c.route} id={c.id} actions={actions} api="/api/checkins/moderate" />
    </section>
  );

  return (
    <main style={{ maxWidth: 640 }}>
      <h1>Review</h1>
      <p style={{ marginTop: 8 }}>
        <Link href="/admin/numbers">Waitlist and numbers</Link>
      </p>
      <h2 style={{ marginTop: 20 }}>Hazards waiting ({pending.length})</h2>
      {pending.length ? pending.map((r) => item(r, <ModerateButtons route={r.route} id={r.id} actions={["approve", "reject"]} />)) : <p className="dim">Nothing to review.</p>}
      <h2 style={{ marginTop: 28 }}>Tips waiting ({tips.pending.length})</h2>
      {tips.pending.length ? tips.pending.map((c) => tipItem(c, ["approve", "reject"])) : <p className="dim">No tips to review.</p>}
      <h2 style={{ marginTop: 28 }}>Live hazards ({live.length})</h2>
      {live.length ? live.map((r) => item(r, <ModerateButtons route={r.route} id={r.id} actions={["reject"]} />)) : <p className="dim">No live reports.</p>}
      <h2 style={{ marginTop: 28 }}>Live tips ({tips.live.length})</h2>
      {tips.live.length ? tips.live.map((c) => tipItem(c, ["reject"])) : <p className="dim">No live tips.</p>}
    </main>
  );
}
