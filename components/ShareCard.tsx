"use client";

import { useRef, useState } from "react";
import { CARD_H, CARD_W, PHOTO_H, PHOTO_Y } from "@/lib/cardLayout";

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((ok, bad) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = bad;
    img.src = src;
  });

/** Puts the rider's photo under the card's see-through band, on the phone. Nothing is uploaded. */
async function withPhoto(card: Blob, photo: File): Promise<Blob> {
  const cardUrl = URL.createObjectURL(card);
  const photoUrl = URL.createObjectURL(photo);
  try {
    const [c, p] = await Promise.all([loadImage(cardUrl), loadImage(photoUrl)]);
    const canvas = document.createElement("canvas");
    canvas.width = CARD_W;
    canvas.height = CARD_H;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#0b0e13";
    ctx.fillRect(0, 0, CARD_W, CARD_H);
    // Fill the band, cropping the photo's edges rather than squashing it.
    const s = Math.max(CARD_W / p.naturalWidth, PHOTO_H / p.naturalHeight);
    const w = p.naturalWidth * s;
    const h = p.naturalHeight * s;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, PHOTO_Y, CARD_W, PHOTO_H);
    ctx.clip();
    ctx.drawImage(p, (CARD_W - w) / 2, PHOTO_Y + (PHOTO_H - h) / 2, w, h);
    ctx.restore();
    ctx.drawImage(c, 0, 0);
    return await new Promise<Blob>((ok, bad) => canvas.toBlob((b) => (b ? ok(b) : bad(new Error("canvas"))), "image/jpeg", 0.9));
  } finally {
    URL.revokeObjectURL(cardUrl);
    URL.revokeObjectURL(photoUrl);
  }
}

/** Shares the ride card image where the phone can share files, and downloads it otherwise. */
export default function ShareCard({ route }: { route: string }) {
  const [file, setFile] = useState<File | null>(null);
  const [photo, setPhoto] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const picker = useRef<HTMLInputElement>(null);

  function choose(f: File | null) {
    setPhoto(f);
    setFile(null);
    setMsg(f ? "Photo added. It stays on your phone." : "");
  }

  /** Makes the card once and keeps it until the photo changes. */
  async function makeCard(): Promise<File> {
    if (file) return file;
    const res = await fetch(`/api/card/${route}${photo ? "?photo=1" : ""}`, { cache: "no-store" });
    if (!res.ok) throw new Error("card");
    const blob = await res.blob();
    const card = photo
      ? new File([await withPhoto(blob, photo)], `${route}-ride.jpg`, { type: "image/jpeg" })
      : new File([blob], `${route}-ride.png`, { type: "image/png" });
    setFile(card);
    return card;
  }

  const failText = () =>
    photo ? "Could not use that photo. Try another one, or share without a photo." : "Could not make the card. Check your signal and try again.";

  async function save() {
    setBusy(true);
    setMsg("");
    try {
      download(await makeCard());
    } catch {
      setMsg(failText());
    }
    setBusy(false);
  }

  async function share() {
    setBusy(true);
    setMsg("");
    try {
      const card = await makeCard();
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
      setMsg(failText());
    }
    setBusy(false);
  }

  function download(card: File) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(card);
    a.download = card.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
    setMsg("Card saved to your downloads.");
  }

  return (
    <div style={{ marginTop: 10 }}>
      <p style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button className="btn" onClick={() => picker.current?.click()} disabled={busy}>
          {photo ? "Change bike photo" : "Add your bike photo"}
        </button>
        {photo && (
          <button className="btn" onClick={() => choose(null)} disabled={busy}>
            Remove photo
          </button>
        )}
        <button className="btn main" onClick={share} disabled={busy}>
          {busy ? "Making card…" : "Share ride card"}
        </button>
        <button className="btn" onClick={save} disabled={busy}>
          Download card
        </button>
      </p>
      <input ref={picker} type="file" accept="image/*" hidden onChange={(e) => choose(e.target.files?.[0] ?? null)} />
      {msg && <p className="dim small" style={{ marginTop: 6 }} role="status">{msg}</p>}
    </div>
  );
}
