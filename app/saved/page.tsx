import type { Metadata } from "next";
import SavedRoutes from "@/components/SavedRoutes";
import { listRoutes } from "@/lib/catalog";

export const metadata: Metadata = { title: "Saved routes", robots: { index: false } };

/** Where the installed app opens. The offline worker keeps a copy, so it works with no network. */
export default function SavedPage() {
  return (
    <main style={{ maxWidth: 640 }}>
      <h1>Saved routes</h1>
      <p className="dim" style={{ marginTop: 6 }}>
        Routes saved on this phone open with no network.
      </p>
      <SavedRoutes titles={Object.fromEntries(listRoutes().map((r) => [r.slug, r.title]))} />
    </main>
  );
}
