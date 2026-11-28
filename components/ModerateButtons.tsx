"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function ModerateButtons({ route, id, actions, api = "/api/reports/moderate" }: { route: string; id: string; actions: ("approve" | "reject")[]; api?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function act(action: "approve" | "reject") {
    setBusy(true);
    setError("");
    const res = await fetch(api, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ route, id, action }),
    }).catch(() => null);
    setBusy(false);
    if (res?.ok) router.refresh();
    else setError("Could not save. Try again.");
  }

  return (
    <p style={{ marginTop: 12, display: "flex", gap: 8 }}>
      {actions.map((a) => (
        <button key={a} className={a === "approve" ? "btn main" : "btn"} onClick={() => act(a)} disabled={busy}>
          {a === "approve" ? "Approve" : actions.length === 1 ? "Remove" : "Reject"}
        </button>
      ))}
      {error && <span className="error">{error}</span>}
    </p>
  );
}
