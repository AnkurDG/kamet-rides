import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import ShareCard from "@/components/ShareCard";
import { riddenRoutes } from "@/lib/catalog";
import { getCheckin } from "@/lib/checkins";
import { dayText, SEASON, seasonProgress } from "@/lib/season";
import { currentUser } from "@/lib/session";
import { getStamps } from "@/lib/stamps";

export const metadata: Metadata = { title: "Passport", robots: { index: false } };

const times = (n: number) => (n === 1 ? "1 day" : `${n} days`);

export default async function PassportPage() {
  const user = await currentUser();
  if (!user) redirect("/login?next=/passport");
  const stamps = await getStamps(user.id);
  const progress = seasonProgress(stamps);
  const rows = await Promise.all(
    riddenRoutes().map(async (r) => ({ route: r, stamp: stamps[r.slug], claim: await getCheckin(r.slug, user.id) })),
  );

  return (
    <main style={{ maxWidth: 640 }}>
      <h1>Passport</h1>
      <p className="dim" style={{ marginTop: 6 }}>
        “Verified” means you checked in on the road. “Claimed” means you told us you rode it.
      </p>

      <section className="card best">
        <p className="eyebrow">Season challenge</p>
        <h2 style={{ marginTop: 4 }}>{SEASON.title}</h2>
        <p>
          <b>
            {progress.done} of {progress.total}
          </b>{" "}
          verified
        </p>
        <progress value={progress.done} max={progress.total} aria-label="Season challenge progress" />
        {progress.complete ? (
          <p style={{ marginTop: 10 }}>
            <span className="tag badge">★ {SEASON.badge}</span>
          </p>
        ) : (
          <p className="dim" style={{ marginTop: 8 }}>
            Only verified check-ins count. Use “Check in here” on the route page while you are on the road.
          </p>
        )}
      </section>

      {rows.map(({ route, stamp, claim }) => {
        const claimDays = claim ? (claim.days ?? [claim.rodeOn]) : [];
        return (
          <section className="card" key={route.slug}>
            <h3>
              <Link href={`/routes/${route.slug}`}>{route.title}</Link>
            </h3>
            <p>
              <span className={stamp ? "tag" : "tag warn"}>{stamp ? "Verified" : claim ? "Claimed" : "Not ridden"}</span>
            </p>
            {stamp && (
              <p className="dim">
                Verified on {times(stamp.count)}. First {dayText(stamp.first)}, last {dayText(stamp.last)}.
              </p>
            )}
            {claim && (
              <p className="dim">
                Logged as ridden on {times(claimDays.length)}, last {dayText(claim.rodeOn)}.
              </p>
            )}
            {(stamp || claim) && <ShareCard route={route.slug} />}
          </section>
        );
      })}
    </main>
  );
}
