"use client";

import { useState } from "react";

export default function ConfirmReport({ route, id }: { route: string; id: string }) {
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function confirm() {
    setBusy(true);
    try {
      const res = await fetch("/api/reports/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ route, id }),
      });
      const j = (await res.json().catch(() => ({}))) as { error?: string };
      setMsg(res.ok ? "Thanks, it stays up longer." : (j.error ?? "Could not confirm."));
    } catch {
      setMsg("No signal. Try again when you're back online.");
    }
    setBusy(false);
  }

  if (msg) return <div className="sub">{msg}</div>;
  return (
    <button className="btn" style={{ padding: "3px 12px", fontSize: 13, marginTop: 6 }} onClick={confirm} disabled={busy}>
      Still there
    </button>
  );
}
