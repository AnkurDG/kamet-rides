import { ROAD_FRESH_DAYS, type CheckinSummary } from "@/lib/checkins";
import { agoText, ROAD_STATES } from "@/lib/roadStates";
import RideCheckin from "./RideCheckin";

/** What the road is like now, from riders who rode it. */
export default function RouteCheckins({ route, summary: s, owner }: { route: string; summary: CheckinSummary; owner: string | null }) {
  return (
    <section className="card" id="checkins">
      <h2>From riders</h2>
      {s.lastRodeOn ? (
        <div className="stats" style={{ marginTop: 6 }}>
          <div>
            <span className="dim">Road now</span>
            <b className={s.road ? `road-${s.road}` : "dim"}>{s.road ? ROAD_STATES[s.road] : "No recent update"}</b>
            {s.road && (
              <span className="dim small">
                {s.recent} ride{s.recent > 1 ? "s" : ""} in {ROAD_FRESH_DAYS} days
              </span>
            )}
          </div>
          <div>
            <span className="dim">Last ridden</span>
            <b>{agoText(s.lastRodeOn)}</b>
          </div>
          {s.riders > 0 && (
            <div>
              <span className="dim">Would ride again</span>
              <b>
                {s.again} of {s.riders}
              </b>
            </div>
          )}
        </div>
      ) : (
        <p>No one has logged this ride yet. Be the first to say how the road is.</p>
      )}
      {s.tips.length > 0 && (
        <>
          <h3 style={{ marginTop: 14 }}>Rider tips</h3>
          <ul>
            {s.tips.map((t) => (
              <li key={t.id}>
                {t.tip} <span className="dim">· {agoText(t.rodeOn)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      <RideCheckin route={route} owner={owner} />
    </section>
  );
}
