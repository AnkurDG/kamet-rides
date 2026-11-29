import Link from "next/link";
import RouteCard, { PlannedCards } from "@/components/RouteCard";
import RouteMap from "@/components/RouteMap";
import WaitlistForm from "@/components/WaitlistForm";
import { getRoute, listRoutes, PLANNED_ROADS } from "@/lib/catalog";
import { currentUser } from "@/lib/session";
import { SITE_NAME } from "@/lib/site";

export default async function Home() {
  const user = await currentUser();
  const featured = getRoute("kharadi-tamhini-ghat")!;
  const routes = listRoutes();
  const ridden = routes.filter((r) => r.ridden).length;
  const joinHref = user ? "/account" : "/login?next=/account";

  return (
    <>
      <div className="hero-wrap topo">
        <section className="hero">
          <div>
            <p className="eyebrow">Riding routes in Maharashtra</p>
            <h1 style={{ marginTop: 10 }}>
              Every road has
              <em>a best stretch.</em>
            </h1>
            <p className="lead">
              Pune routes ridden by the founder, played as a 3D ride before you go. Ride them with Google Maps, check in on the road and
              fill your passport. Every route marks its best 10–15 km, so your camera is rolling when it counts.
            </p>
            <div className="cta">
              <Link className="btn main big" href={`/routes/${featured.slug}`}>
                Watch a route
              </Link>
              <Link className="btn big" href={user ? "/account" : "/#pricing"}>
                {user ? "Your account" : "Join the waitlist"}
              </Link>
            </div>
            <div className="proof">
              <div>
                <b>{ridden}</b>
                <span>Pune routes ridden, {routes.length - ridden + PLANNED_ROADS.length} more coming</span>
              </div>
              <div>
                <b className="hl">10–15 km</b>
                <span>best stretch on each</span>
              </div>
              <div>
                <b>Rs 0</b>
                <span>to ride with Google Maps</span>
              </div>
            </div>
          </div>
          {/* Only the map geometry goes to the browser here, never the road book. */}
          <RouteMap geo={featured.geo} kmOneWay={featured.kmOneWay} highlight={featured.highlight} variant="hero" />
        </section>
      </div>
      <main>

      <section className="section">
        <h2>Why riders use {SITE_NAME}</h2>
        <div className="grid">
          <div className="card">
            <h3>Works with no signal</h3>
            <p className="dim">
              Hills and forest roads lose network. Save a route page and it opens without signal. The season pass (coming soon) adds the
              road book and GPS that work offline.
            </p>
          </div>
          <div className="card">
            <h3>Village-by-village road book</h3>
            <p className="dim">
              Villages in order with km between them, the turns that matter and emergency numbers. Read it like a rally road book. Fuel and
              food stops are still being added.
            </p>
          </div>
          <div className="card">
            <h3>See the ride before you go</h3>
            <p className="dim">
              Every route plays as an animated map with an elevation profile, a difficulty tag and the best season.
            </p>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="card best">
          <h2>
            <span className="hl">The best 10–15 km</span> of every route
          </h2>
          <p className="dim">
            Each route marks one short stretch worth the whole ride: the climb, the bends, the lake. GPS warns you 5 km before it starts,
            so you can stop safely and get your camera rolling.
          </p>
        </div>
      </section>

      <section className="section">
        <h2>How it works</h2>
        <ol className="card" style={{ paddingLeft: 36 }}>
          <li>Pick a route and watch it play.</li>
          <li>Tap “Ride it in Google Maps” and ride.</li>
          <li>At the best stretch or the turn-back point, stop safely and tap “Check in here”.</li>
          <li>Collect the stamp and share your ride card.</li>
        </ol>
      </section>

      <section className="section">
        <h2>Routes in Maharashtra</h2>
        <div className="grid">
          {routes.map((r) => (
            <RouteCard key={r.slug} slug={r.slug} />
          ))}
          <PlannedCards />
        </div>
      </section>

      <section className="section" id="pricing">
        <h2>Pricing</h2>
        <div className="grid">
          <div className="card">
            <h3>Free</h3>
            <p className="price">Rs 0</p>
            <ul className="feat">
              <li>All animated route maps</li>
              <li>Ride it in Google Maps</li>
              <li>Check in on the road and fill your passport</li>
              <li>Save route pages for offline</li>
              <li>Distance, elevation, difficulty and season</li>
              <li className="no">Offline road book and GPS</li>
              <li className="no">GPX and PDF</li>
            </ul>
            <Link className="btn block" href={joinHref}>
              {user ? "Your account" : "Create free account"}
            </Link>
          </div>
          <div className="card" style={{ borderColor: "var(--go)" }}>
            <h3>Season pass</h3>
            <p className="price">Coming soon</p>
            <ul className="feat">
              <li>Everything in Free</li>
              <li>Offline road book with village chain, turns and stops</li>
              <li>GPS “next village” with no network</li>
              <li>GPX for OsmAnd and Organic Maps, printable PDF</li>
            </ul>
            <WaitlistForm signedIn={Boolean(user)} joined={Boolean(user?.waitlist)} />
          </div>
        </div>
      </section>
      </main>
    </>
  );
}
