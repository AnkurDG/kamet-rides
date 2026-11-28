"use client";

import { useState } from "react";

/** Phone share sheet where available (WhatsApp, Instagram and the rest); WhatsApp and copy-link otherwise. */
export default function ShareRoute({ title, text, url }: { title: string; text: string; url: string }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return; // the rider closed the sheet
      }
    }
    setOpen((o) => !o);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
      <button className="btn" onClick={share}>
        Share route
      </button>
      {open && (
        <>
          <a className="btn" href={`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`} target="_blank" rel="noopener noreferrer">
            WhatsApp
          </a>
          <button className="btn" onClick={copy}>
            {copied ? "Link copied ✓" : "Copy link"}
          </button>
        </>
      )}
    </div>
  );
}
