import type { Metadata } from "next";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = { title: "Terms" };

// Draft. Have it reviewed before launch, and before taking payments.
export default function Terms() {
  return (
    <main style={{ maxWidth: 700 }}>
      <h1>Terms</h1>
      <p className="dim" style={{ marginTop: 6 }}>Draft, not yet reviewed.</p>
      <section className="card">
        <p>
          {SITE_NAME} routes, road books and GPS are planning aids. Roads, closures, weather and fuel availability change. Follow road
          signs, traffic rules and local advice, and ride within your limits.
        </p>
        <p>Do not use your phone while riding. Stop safely before you check the route.</p>
        <p>Map data © OpenStreetMap contributors, available under the Open Database Licence.</p>
      </section>
    </main>
  );
}
