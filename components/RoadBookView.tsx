import type { PublicReport } from "@/lib/reports";
import type { PoiKind, Route } from "@/lib/routes";

const KIND: Record<PoiKind, string> = {
  fuel: "Fuel",
  food: "Food",
  hospital: "Hospital",
  clinic: "Clinic",
  police: "Police",
  puncture: "Puncture / tyres",
};

const km = (k: number) => k.toFixed(1);

/** The members-only road book. Server component: also used on the print page. */
export default function RoadBookView({ route, reports = [] }: { route: Route; reports?: PublicReport[] }) {
  const rb = route.roadbook;
  const pois = (kinds: PoiKind[]) => rb.pois.filter((p) => kinds.includes(p.kind));
  // Village chain with turns and stops listed under the village they come after.
  const marks = [
    { km: route.highlight.fromKm, text: "★ Best stretch starts. Camera on." },
    { km: route.highlight.toKm, text: "Best stretch ends" },
  ];
  const warnings = reports.map((r) => ({ km: r.km, text: `⚠ Reported: ${r.label}${r.note ? `. ${r.note}` : ""}` }));
  const groups = rb.villages.map((v, i) => {
    const end = rb.villages[i + 1]?.km ?? Infinity;
    const inRange = <T extends { km: number }>(list: T[]) => list.filter((x) => x.km >= v.km && x.km < end);
    return { v, turns: inRange(rb.turns), stops: inRange(rb.pois), marks: inRange(marks), warnings: inRange(warnings) };
  });

  return (
    <>
      <section className="card">
        <h2>Road book, outbound</h2>
        <p className="dim">
          Km from {route.geo.places[0]?.name}. Turns are for the way out. On the way back, follow the village names in reverse. Draft from
          OpenStreetMap; check on the ride.
        </p>
        <ol className="chain">
          {groups.map(({ v, turns, stops, marks: ms, warnings: ws }) => (
            <li key={`${v.km}-${v.name}`}>
              <span className="km">{km(v.km)}</span>
              <div>
                <b>{v.name}</b>
                {ms.map((m) => (
                  <div key={m.text} className="sub hl">
                    {km(m.km)} km · {m.text}
                  </div>
                ))}
                {ws.map((w, j) => (
                  <div key={`w${j}`} className="sub warn-t">
                    {km(w.km)} km · {w.text}
                  </div>
                ))}
                {turns.map((t, j) => (
                  <div key={`t${j}`} className="sub">
                    {km(t.km)} km · {t.text}
                  </div>
                ))}
                {stops.map((p, j) => (
                  <div key={`p${j}`} className="sub">
                    {km(p.km)} km · {KIND[p.kind]}: {p.name}
                  </div>
                ))}
              </div>
            </li>
          ))}
        </ol>
      </section>

      <div className="grid" style={{ marginTop: 16 }}>
        <section className="card">
          <h3>Fuel</h3>
          {pois(["fuel"]).length ? (
            <ul>
              {pois(["fuel"]).map((p) => (
                <li key={p.km + p.name}>
                  {km(p.km)} km · {p.name}
                </li>
              ))}
            </ul>
          ) : (
            <p className="dim">None listed yet.</p>
          )}
        </section>
        <section className="card">
          <h3>Network dead zones</h3>
          {rb.deadZones.length ? (
            <ul>
              {rb.deadZones.map((z) => (
                <li key={z.fromKm}>
                  {z.fromKm === z.toKm ? `Around km ${km(z.fromKm)}` : `${km(z.fromKm)}–${km(z.toKm)} km`}
                  {z.note ? ` · ${z.note}` : ""}
                </li>
              ))}
            </ul>
          ) : (
            <p className="dim">Not recorded yet. Note where your signal drops on the next ride.</p>
          )}
        </section>
        <section className="card">
          <h3>Emergency</h3>
          <ul>
            {rb.emergency.map((e) => (
              <li key={e.number}>
                {e.label}: <a href={`tel:${e.number}`}>{e.number}</a>
              </li>
            ))}
            {pois(["hospital", "clinic", "police", "puncture"]).map((p) => (
              <li key={p.km + p.name}>
                {km(p.km)} km · {KIND[p.kind]}: {p.name}
              </li>
            ))}
          </ul>
        </section>
      </div>

      {rb.notes.length > 0 && (
        <section className="card">
          <h3>Rider notes</h3>
          <ul>
            {rb.notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
