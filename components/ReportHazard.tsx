"use client";

import { useEffect, useState } from "react";
import { flush, submit as send, waiting as countWaiting } from "@/lib/offlineQueue";
import { REPORT_KINDS, type ReportKind } from "@/lib/reportKinds";

const API = "/api/reports";

const newCid = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(36).padStart(2, "0")).join("").slice(0, 20);

/** `owner` is the signed-in rider's id, or null when logged out. */
export default function ReportHazard({ route, kmOneWay, owner }: { route: string; kmOneWay: number; owner: string | null }) {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<ReportKind | null>(null);
  const [note, setNote] = useState("");
  const [where, setWhere] = useState<"gps" | "km">("gps");
  const [km, setKm] = useState(0);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [waiting, setWaiting] = useState(0);

  useEffect(() => {
    if (!owner) return;
    const retry = () => flush(owner).then(() => setWaiting(countWaiting(owner, API)));
    retry();
    addEventListener("online", retry);
    return () => removeEventListener("online", retry);
  }, [owner]);

  if (!owner) {
    return (
      <p className="dim" style={{ marginTop: 12 }}>
        <a href={`/login?next=/routes/${route}`}>Log in</a> to report a hazard on this road.
      </p>
    );
  }

  const position = (): Promise<{ lat: number; lon: number } | null> =>
    new Promise((resolve) => {
      if (!("geolocation" in navigator)) return resolve(null);
      navigator.geolocation.getCurrentPosition(
        (p) => resolve({ lat: p.coords.latitude, lon: p.coords.longitude }),
        () => resolve(null),
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 },
      );
    });

  async function submit() {
    if (!owner) return;
    if (!kind) return setMsg({ text: "Pick what you saw.", ok: false });
    setBusy(true);
    setMsg(null);
    const r: Record<string, unknown> = { route, kind, note: note.trim() || undefined, cid: newCid() };
    if (where === "gps") {
      const p = await position();
      if (!p) {
        setBusy(false);
        setWhere("km");
        return setMsg({ text: "No GPS fix. Pick the km on the route instead.", ok: false });
      }
      r.lat = p.lat;
      r.lon = p.lon;
    } else r.km = km;

    const res = await send(API, owner, r);
    setBusy(false);
    if (res.state === "refused") return setMsg({ text: res.error, ok: false });
    if (res.state === "lost") return setMsg({ text: "No signal, and this phone would not save it. Try again later.", ok: false });
    if (res.state === "later") {
      setWaiting(countWaiting(owner, API));
      setMsg({ text: "No signal. Saved on this phone; it sends by itself when you're back online.", ok: true });
    } else setMsg({ text: "Thanks. It shows here once it's checked, usually within a day.", ok: true });
    setKind(null);
    setNote("");
    setOpen(false);
  }

  return (
    <div style={{ marginTop: 14 }}>
      {!open && (
        <button className="btn main" onClick={() => setOpen(true)}>
          Report a hazard
        </button>
      )}
      {open && (
        <div className="report-form">
          <p className="dim">Stop somewhere safe first. What did you see?</p>
          <div className="kinds" role="radiogroup" aria-label="Hazard">
            {(Object.keys(REPORT_KINDS) as ReportKind[]).map((k) => (
              <button key={k} role="radio" aria-checked={kind === k} className="btn" onClick={() => setKind(k)}>
                {REPORT_KINDS[k]}
              </button>
            ))}
          </div>
          <label className="field">
            Details (optional)
            <input type="text" maxLength={140} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Cattle on the bend after the temple, evenings" />
          </label>
          <div style={{ marginTop: 12, display: "flex", gap: 14, flexWrap: "wrap" }} className="dim">
            <label>
              <input type="radio" name="where" checked={where === "gps"} onChange={() => setWhere("gps")} /> Where I am now (GPS)
            </label>
            <label>
              <input type="radio" name="where" checked={where === "km"} onChange={() => setWhere("km")} /> At a km on the route
            </label>
          </div>
          {where === "km" && (
            <label className="field">
              Km from the start: <b>{km.toFixed(1)}</b>
              <input type="range" min={0} max={kmOneWay} step={0.1} value={km} onChange={(e) => setKm(Number(e.target.value))} style={{ width: "100%" }} />
            </label>
          )}
          <p style={{ marginTop: 14, display: "flex", gap: 10 }}>
            <button className="btn main" onClick={submit} disabled={busy}>
              {busy ? "Sending…" : "Send report"}
            </button>
            <button className="btn" onClick={() => setOpen(false)} disabled={busy}>
              Cancel
            </button>
          </p>
        </div>
      )}
      {msg && (
        <p className={msg.ok ? "ok" : "error"} style={{ marginTop: 10 }} role="status">
          {msg.text}
        </p>
      )}
      {waiting > 0 && !msg && (
        <p className="dim" style={{ marginTop: 10 }}>
          {waiting} report{waiting > 1 ? "s" : ""} waiting for signal on this phone.
        </p>
      )}
    </div>
  );
}
