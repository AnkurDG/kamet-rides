"use client";

import { useState } from "react";
import { clearOffline } from "./AccountActions";

/** Two taps, so it cannot happen by accident. */
export default function DeleteAccount() {
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function remove() {
    setBusy(true);
    setError("");
    const res = await fetch("/api/account/delete", { method: "POST" }).catch(() => null);
    if (!res?.ok) {
      setBusy(false);
      return setError("Could not delete. Try again.");
    }
    await clearOffline();
    location.href = "/";
  }

  return (
    <div style={{ marginTop: 12, display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
      {sure ? (
        <>
          <button className="btn main" onClick={remove} disabled={busy}>
            {busy ? "Deleting…" : "Yes, delete everything"}
          </button>
          <button className="btn" onClick={() => setSure(false)} disabled={busy}>
            Cancel
          </button>
          <span className="dim">This cannot be undone.</span>
        </>
      ) : (
        <button className="btn" onClick={() => setSure(true)}>
          Delete my account
        </button>
      )}
      {error && <span className="error" role="alert">{error}</span>}
    </div>
  );
}
