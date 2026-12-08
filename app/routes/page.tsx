import type { Metadata } from "next";
import RouteCard, { PlannedCards } from "@/components/RouteCard";
import { listRoutes } from "@/lib/catalog";

export const metadata: Metadata = { title: "Routes" };

export default function RoutesPage() {
  return (
    <main>
      <h1>Routes in Maharashtra</h1>
      <p className="dim" style={{ marginTop: 6 }}>
        The <span className="hl">yellow</span> part is the best stretch to ride and film. &ldquo;Ridden by us&rdquo; marks the roads we have
        ridden ourselves.
      </p>
      <div className="grid" style={{ marginTop: 16 }}>
        {listRoutes().map((r) => (
          <RouteCard key={r.slug} slug={r.slug} />
        ))}
        <PlannedCards />
      </div>
    </main>
  );
}
