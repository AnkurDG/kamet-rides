import { seasonFor, monthOf } from "@/lib/rideMonths";
import { todayIst } from "@/lib/roadStates";

/** "Good to ride now", "Check before you go" or "Off season", for today's month in India. */
export default function SeasonTag({ slug, withNote = false }: { slug: string; withNote?: boolean }) {
  const s = seasonFor(slug, monthOf(todayIst()));
  if (!s) return null;
  const cls = s.status === "good" ? "tag season-good" : "tag warn";
  if (!withNote || !s.note) return <span className={cls}>{s.label}</span>;
  return (
    <>
      <span className={cls}>{s.label}</span>
      <span className="dim small" style={{ flexBasis: "100%" }}>{s.note}</span>
    </>
  );
}
