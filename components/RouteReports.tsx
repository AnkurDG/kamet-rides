import type { PublicReport } from "@/lib/reports";
import { LIFE_DAYS } from "@/lib/reports";
import ConfirmReport from "./ConfirmReport";
import ReportHazard from "./ReportHazard";

function ago(iso: string): string {
  const d = Math.floor((Date.now() - Date.parse(iso)) / 86400000);
  return d <= 0 ? "today" : d === 1 ? "yesterday" : `${d} days ago`;
}

/** Rider reports on this road. Public: hazard warnings are safety information. */
export default function RouteReports(props: { route: string; kmOneWay: number; startName: string; reports: PublicReport[]; owner: string | null }) {
  const { reports } = props;
  return (
    <section className="card" id="reports">
      <h2>Road reports</h2>
      <p className="dim">
        What riders saw on this road that maps don&apos;t show. Checked before they appear, and gone after {LIFE_DAYS} days unless another rider
        confirms them. Saved with the offline pack.
      </p>
      {reports.length ? (
        <ol className="chain" style={{ marginTop: 12 }}>
          {reports.map((r) => (
            <li key={r.id}>
              <span className="km">{r.km.toFixed(1)}</span>
              <div>
                <b className="warn-t">⚠ {r.label}</b>
                {r.note && <div className="sub">{r.note}</div>}
                <div className="sub">
                  Reported {ago(r.createdAt)}
                  {r.confirms > 0 && ` · confirmed by ${r.confirms} rider${r.confirms > 1 ? "s" : ""}`}
                </div>
                {props.owner && <ConfirmReport route={props.route} id={r.id} />}
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p style={{ marginTop: 10 }}>No reports right now. Rode it recently? Tell other riders what to expect.</p>
      )}
      <p className="dim small" style={{ marginTop: 8 }}>
        Km from {props.startName}, outbound.
      </p>
      <ReportHazard route={props.route} kmOneWay={props.kmOneWay} owner={props.owner} />
    </section>
  );
}
