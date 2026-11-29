"use client";

import { useState } from "react";

/** Join the waitlist with just an email. A signed-in rider needs only the button. */
export default function WaitlistForm({ signedIn, joined, interest }: { signedIn: boolean; joined?: boolean; interest?: "android" }) {
  const [email, setEmail] = useState("");
  const [bike, setBike] = useState("");
  const [website, setWebsite] = useState("");
  const [done, setDone] = useState(Boolean(joined));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function join(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/waitlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, bike, website, interest }),
    }).catch(() => null);
    setBusy(false);
    if (res?.ok) return setDone(true);
    const j = (await res?.json().catch(() => null)) as { error?: string } | null;
    setError(j?.error ?? "No network. Connect and try again.");
  }

  const news = interest === "android" ? "if we build the Android voice alert" : "when the season pass opens";
  if (done) return <p className="ok" role="status">You are on the list. We will email you {news}.</p>;
  return (
    <form onSubmit={join} style={{ textAlign: "left" }}>
      {!signedIn && (
        <label className="field">
          Email
          <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
      )}
      {!interest && (
        <label className="field">
          Your bike (optional)
          <input type="text" maxLength={60} value={bike} onChange={(e) => setBike(e.target.value)} placeholder="e.g. Himalayan 450" />
        </label>
      )}
      <input
        name="website"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        style={{ position: "absolute", left: -9999, width: 1, height: 1 }}
      />
      {error && <p className="error" role="alert" style={{ marginTop: 8 }}>{error}</p>}
      <button className="btn main block" style={{ marginTop: 12 }} disabled={busy}>
        {busy ? "Joining…" : interest ? "I want this" : "Join the waitlist"}
      </button>
      <p className="dim small" style={{ marginTop: 8 }}>
        We email you {news}. See <a href="/privacy">Privacy</a>.
      </p>
    </form>
  );
}
