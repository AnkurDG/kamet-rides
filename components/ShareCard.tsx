"use client";

import { useState } from "react";

/** Shares the ride card image where the phone can share files, and downloads it otherwise. */
export default function ShareCard({ route }: { route: string }) {
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  async function share() {
    setBusy(true);
    setMsg("");
    try {
      let card = file;
      if (!card) {
        const res = await fetch(`/api/card/${route}`, { cache: "no-store" });
        if (!res.ok) throw new Error("card");
        card = new File([await res.blob()], `${route}-ride.png`, { type: "image/png" });
        setFile(card);
      }
      if (navigator.canShare?.({ files: [card] })) {
        try {
          await navigator.share({ files: [card] });
        } catch (e) {
          const name = (e as Error).name;
          // Some phones refuse to open the share sheet after a slow download; the next tap is instant.
          if (name === "NotAllowedError") setMsg("Card ready. Tap again to share.");
          else if (name !== "AbortError") download(card);
        }
      } else download(card);
    } catch {
      setMsg("Could not make the card. Check your signal and try again.");
    }
    setBusy(false);
  }

  function download(card: File) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(card);
    a.download = card.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
    setMsg("Card downloaded.");
  }

  return (
    <div style={{ marginTop: 10 }}>
      <button className="btn" onClick={share} disabled={busy}>
        {busy ? "Making card…" : "Share ride card"}
      </button>
      {msg && <p className="dim small" style={{ marginTop: 6 }} role="status">{msg}</p>}
    </div>
  );
}
