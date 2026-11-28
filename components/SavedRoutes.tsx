"use client";

import { useEffect, useState } from "react";

/** Asks the offline worker what is saved. Null when it cannot say. */
function savedPages(): Promise<string[] | null> {
  if (!("serviceWorker" in navigator)) return Promise.resolve(null);
  return new Promise((resolve) => {
    setTimeout(() => resolve(null), 8000);
    navigator.serviceWorker.ready.then((reg) => {
      const ch = new MessageChannel();
      ch.port1.onmessage = (e) => resolve((e.data as { pages?: string[] }).pages ?? null);
      reg.active?.postMessage({ type: "list" }, [ch.port2]);
    });
  });
}

export default function SavedRoutes({ titles }: { titles: Record<string, string> }) {
  const [slugs, setSlugs] = useState<string[] | null | undefined>(undefined);

  useEffect(() => {
    savedPages().then((pages) =>
      setSlugs(pages && pages.map((p) => /^\/routes\/([a-z0-9-]+)$/.exec(p)?.[1]).filter((s): s is string => Boolean(s))),
    );
  }, []);

  // Plain links: a full page load is what the offline worker can answer.
  return (
    <>
      <section className="card" aria-live="polite">
        {slugs === undefined ? (
          <p className="dim">Looking on this phone…</p>
        ) : slugs === null ? (
          <p>This browser cannot list saved routes.</p>
        ) : slugs.length ? (
          <ul>
            {slugs.map((s) => (
              <li key={s}>
                <a href={`/routes/${s}`}>{Object.hasOwn(titles, s) ? titles[s] : s}</a>
              </li>
            ))}
          </ul>
        ) : (
          <p>Nothing saved yet. With signal, open a route and tap “Save for offline”.</p>
        )}
      </section>
      <p style={{ marginTop: 16, display: "flex", gap: 10, flexWrap: "wrap" }}>
        <a className="btn main" href="/routes">All routes</a>
        <a className="btn" href="/passport">Passport</a>
        <a className="btn" href="/account">Account</a>
      </p>
    </>
  );
}
