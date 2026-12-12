import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import CheckInHere from "@/components/CheckInHere";
import MapsButton from "@/components/MapsButton";
import RoadBookView from "@/components/RoadBookView";
import RouteCheckins from "@/components/RouteCheckins";
import RouteMap from "@/components/RouteMap";
import RouteReports from "@/components/RouteReports";
import SeasonTag from "@/components/SeasonTag";
import ShareRoute from "@/components/ShareRoute";
import SaveOffline from "@/components/SaveOffline";
import WaitlistForm from "@/components/WaitlistForm";
import { getRoute, listRoutes } from "@/lib/catalog";
import { routeSummary } from "@/lib/checkins";
import { checkpointsFor } from "@/lib/checkpoints";
import { routeMapsUrl } from "@/lib/gmaps";
import { siteUrl } from "@/lib/config";
import { liveReports } from "@/lib/reports";
import { currentUser } from "@/lib/session";
import { isMember } from "@/lib/users";

type Params = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return listRoutes().map((r) => ({ slug: r.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const r = getRoute((await params).slug);
  if (!r) return {};
  if (!r.open) return { title: `${r.title}: coming soon`, robots: { index: false } };
  const description = `Best ${Math.round(r.highlight.toKm - r.highlight.fromKm)} km: ${r.highlight.name}. ${r.summary}`;
  // Link previews in WhatsApp and Instagram.
  return {
    title: r.title,
    description,
    alternates: { canonical: `/routes/${r.slug}` },
    openGraph: { title: `${r.title} · ride route from Pune`, description, url: `/routes/${r.slug}`, type: "article" },
    twitter: { card: "summary_large_image", title: r.title, description },
  };
}

export default async function RoutePage({ params }: Params) {
  const route = getRoute((await params).slug);
  if (!route) notFound();
  if (!route.open) {
    return (
      <main style={{ maxWidth: 640 }}>
        <p className="eyebrow">{route.region}</p>
        <h1 style={{ marginTop: 6 }}>{route.title}</h1>
        <p style={{ marginTop: 12 }}>
          <span className="tag warn">Coming soon</span>
        </p>
        <p style={{ marginTop: 12 }}>We have not ridden this one yet. It opens here once we have.</p>
        <p style={{ marginTop: 16 }}>
          <Link className="btn main" href="/routes">
            See ridden routes
          </Link>
        </p>
      </main>
    );
  }
  const user = await currentUser();
  const member = isMember(user);
  const rb = route.roadbook;
  const lo = Math.min(...route.geo.elev.map((e) => e[1]));
  const hi = Math.max(...route.geo.elev.map((e) => e[1]));
  const reports = await liveReports(route.slug);
  const hazards = reports.map((r) => ({ km: r.km, label: r.label }));
  const checkins = await routeSummary(route.slug);

  return (
    <main>
      <div className="route-head">
      <p className="eyebrow">{route.region}</p>
      <h1 style={{ marginTop: 6 }}>{route.title}</h1>
      <p className="dim">
        From {route.startName} and back · about {Math.round(route.kmOneWay * 2)} km
      </p>
      <p style={{ marginTop: 8, display: "flex", gap: 8, flexWrap: "wrap" }}>
        <span className="tag">{route.difficulty}</span>
        {route.riddenByUs && <span className="tag warn">Ridden by us</span>}
        {route.creatorCredits?.map((c, i) => (
          <a key={c.videoUrl} href={`#riders-pick-${i + 1}`} className="tag badge">
            Rider&apos;s pick: {c.name}
          </a>
        ))}
        <SeasonTag slug={route.slug} withNote />
      </p>
      {route.warning && (
        <p className="card" style={{ marginTop: 12, borderColor: "var(--bad)" }} role="note">
          <b style={{ color: "var(--bad)" }}>Check before you go.</b> {route.warning}
        </p>
      )}
      <p className="dim" style={{ marginTop: 8, fontSize: 16 }}>{route.summary}</p>
      <div style={{ marginTop: 14 }} className="no-print">
        <MapsButton href={routeMapsUrl(route)} slug={route.slug} />
      </div>
      <details style={{ marginTop: 14 }} className="no-print">
        <summary>Want a voice alert when the best stretch starts?</summary>
        <p className="dim" style={{ marginTop: 8 }}>
          An idea we are testing for Android: you ride with Google Maps and hear a short line in your helmet. Not built yet.
        </p>
        <WaitlistForm signedIn={Boolean(user)} interest="android" />
      </details>
      <div style={{ marginTop: 14 }} className="no-print">
        <CheckInHere route={route.slug} owner={user?.id ?? null} checkpoints={checkpointsFor(route)} />
      </div>
      <div style={{ marginTop: 12 }} className="no-print">
        <ShareRoute title={route.title} text={`${route.title}: best ${Math.round(route.highlight.toKm - route.highlight.fromKm)} km is ${route.highlight.name}. Animated route, offline road book and GPS on`} url={`${siteUrl()}/routes/${route.slug}`} />
      </div>
      </div>

      {/* Members get the GPS panel; the road book data is only sent to members. */}
      <RouteMap geo={route.geo} kmOneWay={route.kmOneWay} highlight={route.highlight} gps={member ? { villages: rb.villages, pois: rb.pois } : undefined} hazards={hazards} />

      <div className="stats">
        <div>
          <span className="dim">Round trip</span>
          <b>about {Math.round(route.kmOneWay * 2)} km</b>
        </div>
        <div>
          <span className="dim">Saddle time (estimate)</span>
          <b>{route.rideTime}</b>
        </div>
        <div>
          <span className="dim">Elevation</span>
          <b>
            {Math.round(lo)}–{Math.round(hi)} m
          </b>
        </div>
        <div>
          <span className="dim">Best season</span>
          <b style={{ fontSize: 14, fontWeight: 500 }}>{route.season}</b>
        </div>
      </div>

      <RouteCheckins route={route.slug} summary={checkins} owner={user?.id ?? null} />

      <section className="card best">
        <h2>
          <span className="hl">Best stretch:</span> {route.highlight.name}
        </h2>
        <p>
          <b>{Math.round(route.highlight.toKm - route.highlight.fromKm)} km</b>, from km {route.highlight.fromKm.toFixed(1)} to{" "}
          {route.highlight.toKm.toFixed(1)} after {route.startName}. {route.highlight.why}
        </p>
        {route.creatorCredits?.map((c, i) => (
          <div key={c.videoUrl} id={`riders-pick-${i + 1}`} className="pick">
            <p className="eyebrow">Best stretch picked by</p>
            <p className="pick-name">{c.name}</p>
            <p className="small">
              Instagram:{" "}
              <a href={`https://www.instagram.com/${c.instagram}/`} target="_blank" rel="noopener noreferrer">
                @{c.instagram}
              </a>
            </p>
            <p>{c.pick}</p>
            <p>
              <a className="btn main no-print" href={c.videoUrl} target="_blank" rel="noopener noreferrer">
                Watch their ride
              </a>
            </p>
          </div>
        ))}
        {route.facts.filming.length > 0 && (
          <>
            <h3 style={{ marginTop: 12 }}>Filming</h3>
            <ul>
              {route.facts.filming.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          </>
        )}
        <p className="dim" style={{ marginTop: 8 }}>
          {member
            ? "GPS warns you 5 km before it starts, so you can stop safely and start recording."
            : "Members get a GPS alert 5 km before it starts, so they can stop safely and start recording."}
        </p>
      </section>

      <section className="card">
        <h2>Before you go</h2>
        <p>
          <b>Avoid:</b> {route.facts.avoid}
        </p>
        <p>
          <b>Why {route.difficulty.toLowerCase()}:</b> {route.facts.difficultyWhy}
        </p>
        {route.facts.hazards.length > 0 && (
          <>
            <h3 style={{ marginTop: 12 }}>Hazards reported</h3>
            <ul>
              {route.facts.hazards.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
          </>
        )}
        {route.facts.rules.length > 0 && (
          <>
            <h3 style={{ marginTop: 12 }}>Rules and fees</h3>
            <ul>
              {route.facts.rules.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
          </>
        )}
        <p className="dim" style={{ marginTop: 8 }}>
          Closures change often. Check local news the day before you ride.
        </p>
      </section>

      <section className="card no-print">
        <h2>{member ? "Offline pack" : "Save for the ride"}</h2>
        <SaveOffline path={`/routes/${route.slug}`} pass={member} />
        {member && (
          <>
            <p style={{ marginTop: 12, display: "flex", gap: 10, flexWrap: "wrap" }}>
              <a className="btn" href={`/api/gpx/${route.slug}`}>Download GPX</a>
              <Link className="btn" href={`/routes/${route.slug}/print`}>PDF road book</Link>
            </p>
            <p className="dim" style={{ marginTop: 8 }}>
              GPX opens in OsmAnd or Organic Maps. Download their offline map of Maharashtra too.
            </p>
          </>
        )}
      </section>

      {member ? (
        <>
          <RoadBookView route={route} reports={reports} />
        </>
      ) : (
        <section className="card lock">
          <h2>Offline road book · members</h2>
          <p className="dim">
            {rb.villages.length} villages in order with km, {rb.turns.length} turns, emergency numbers, GPS that works with no network, GPX and a
            printable PDF.
          </p>
          <p style={{ marginTop: 12 }}>
            <b>Season pass, coming soon.</b>
          </p>
          <div style={{ maxWidth: 360, margin: "12px auto 0" }}>
            <WaitlistForm signedIn={Boolean(user)} joined={Boolean(user?.waitlist)} />
          </div>
        </section>
      )}

      <RouteReports route={route.slug} kmOneWay={route.kmOneWay} startName={route.startName} reports={reports} owner={user?.id ?? null} />

      {route.facts.gaps.length > 0 && (
        <section className="card">
          <h3>Not confirmed yet</h3>
          <ul className="small dim">
            {route.facts.gaps.map((g) => (
              <li key={g}>{g}</li>
            ))}
          </ul>
        </section>
      )}

      <p className="dim small" style={{ marginTop: 16 }}>
        Not a replacement for road signs or local advice.
      </p>
    </main>
  );
}
