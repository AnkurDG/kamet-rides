import Link from "next/link";
import { routeMapsUrl } from "@/lib/gmaps";
import { getRoute } from "@/lib/catalog";
import { routeSummary, summaryLine } from "@/lib/checkins";
import { agoText } from "@/lib/roadStates";
import MapsButton from "./MapsButton";
import RouteThumb from "./RouteThumb";

/** Route card with a mini map. Only geometry and public facts are rendered. */
export default async function RouteCard({ slug }: { slug: string }) {
  const r = getRoute(slug);
  if (!r) return null;
  if (!r.ridden) {
    return (
      <div className="card soon">
        <h3>{r.title}</h3>
        <p className="dim">{r.region}</p>
        <p style={{ marginTop: 8 }}>
          <span className="tag warn">Coming soon</span>
        </p>
      </div>
    );
  }
  const len = r.highlight.toKm - r.highlight.fromKm;
  const rides = summaryLine(await routeSummary(slug), agoText);
  return (
    <div className="card route-card">
      <Link href={`/routes/${r.slug}`} style={{ textDecoration: "none", display: "block" }}>
        <RouteThumb line={r.geo.line} kmOneWay={r.kmOneWay} highlight={r.highlight} />
        <h3>{r.title}</h3>
        <p className="dim">{r.region}</p>
        <p style={{ marginTop: 8 }} className="small">
          <span className="hl">■</span> Best {Math.round(len)} km: {r.highlight.name}
        </p>
        <p style={{ marginTop: 8, display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <span className="tag">Ridden by us</span>
          <span className="tag warn">{r.difficulty}</span>
          <span className="dim">{Math.round(r.kmOneWay * 2)} km round trip</span>
        </p>
        {rides && (
          <p className="small dim" style={{ marginTop: 8 }}>
            {rides}
          </p>
        )}
      </Link>
      <div style={{ marginTop: 12 }}>
        <MapsButton href={routeMapsUrl(r)} slug={r.slug} />
      </div>
    </div>
  );
}
