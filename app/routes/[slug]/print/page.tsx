import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import PrintButton from "@/components/PrintButton";
import RoadBookView from "@/components/RoadBookView";
import { getRiddenRoute } from "@/lib/catalog";
import { liveReports } from "@/lib/reports";
import { currentUser } from "@/lib/session";
import { isMember } from "@/lib/users";

type Params = { params: Promise<{ slug: string }> };

export const metadata: Metadata = { title: "Road book", robots: { index: false } };

/** Printable road book. "Save as PDF" in the print dialog gives the PDF. */
export default async function PrintPage({ params }: Params) {
  const { slug } = await params;
  const route = getRiddenRoute(slug);
  if (!route) notFound();
  const user = await currentUser();
  if (!user) redirect(`/login?next=/routes/${slug}/print`);
  if (!isMember(user)) redirect(`/routes/${slug}`);
  return (
    <main>
      <h1>{route.title}</h1>
      <p className="dim" style={{ marginTop: 6 }}>
        About {route.kmOneWay.toFixed(0)} km each way · {route.difficulty} · {route.season}
      </p>
      <p className="no-print" style={{ marginTop: 12 }}>
        <PrintButton />
      </p>
      <RoadBookView route={route} reports={await liveReports(route.slug)} />
    </main>
  );
}
