"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { flush, submit, waiting } from "@/lib/offlineQueue";
import { BACKDATE_DAYS, ROAD_STATES, TIP_MAX, todayIst, type RoadState } from "@/lib/roadStates";
import ShareCard from "./ShareCard";

const API = "/api/checkins";

/** "I rode this": three taps and an optional tip. Works with no signal. */
export default function RideCheckin({ route, owner }: { route: string; owner: string | null }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [road, setRoad] = useState<RoadState | null>(null);
  const [again, setAgain] = useState<boolean | null>(null);
  const [tip, setTip] = useState("");
  const [rodeOn, setRodeOn] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [queued, setQueued] = useState(0);
  const [rode, setRode] = useState(false);

  useEffect(() => {
    if (!owner) return;
    const retry = () => flush(owner).then(() => setQueued(waiting(owner, API)));
    retry();
    addEventListener("online", retry);
    return () => removeEventListener("online", retry);
  }, [owner]);

  if (!owner) {
    return (
      <p className="dim" style={{ marginTop: 12 }}>
        <a href={`/login?next=/routes/${route}`}>Log in</a> to add your ride.
      </p>
    );
  }

  async function send() {
    if (!owner) return;
    if (!road) return setMsg({ text: "Say how the road was.", ok: false });
    if (again === null) return setMsg({ text: "Say if you would ride it again.", ok: false });
    setBusy(true);
    setMsg(null);
    const res = await submit(API, owner, { route, road, again, tip: tip.trim() || undefined, rodeOn });
    setBusy(false);
    if (res.state === "refused") return setMsg({ text: res.error, ok: false });
    if (res.state === "lost") return setMsg({ text: "No signal, and this phone would not save it. Try again later.", ok: false });
    if (res.state === "later") {
      setQueued(waiting(owner, API));
      setMsg({ text: "No signal. Saved on this phone; it sends by itself when you're back online.", ok: true });
    } else {
      setMsg({ text: res.data.tipPending ? "Thanks. Your tip shows once it's checked." : "Thanks. Your ride is counted.", ok: true });
      setRode(true);
      router.refresh();
    }
    setOpen(false);
    setTip("");
  }

  const today = todayIst();
  const earliest = todayIst(Date.now() - BACKDATE_DAYS * 86400000);

  return (
    <div style={{ marginTop: 14 }} className="no-print">
      {!open && (
        <button
          className="btn main"
          onClick={() => {
            setRodeOn(todayIst());
            setMsg(null);
            setRode(false);
            setOpen(true);
          }}
        >
          I rode this
        </button>
      )}
      {open && (
        <div className="report-form">
          <p className="dim">How was the road?</p>
          <div className="kinds" role="radiogroup" aria-label="Road condition">
            {(Object.keys(ROAD_STATES) as RoadState[]).map((s) => (
              <button key={s} role="radio" aria-checked={road === s} className="btn" onClick={() => setRoad(s)}>
                {ROAD_STATES[s]}
              </button>
            ))}
          </div>
          <p className="dim" style={{ marginTop: 12 }}>
            Would you ride it again?
          </p>
          <div className="kinds" role="radiogroup" aria-label="Would ride again">
            <button role="radio" aria-checked={again === true} className="btn" onClick={() => setAgain(true)}>
              Yes
            </button>
            <button role="radio" aria-checked={again === false} className="btn" onClick={() => setAgain(false)}>
              No
            </button>
          </div>
          <label className="field">
            One tip for the next rider (optional)
            <input type="text" maxLength={TIP_MAX} value={tip} onChange={(e) => setTip(e.target.value)} placeholder="e.g. Start before 7, dhabas open at 8" />
          </label>
          <label className="field">
            Day you rode
            <input type="date" min={earliest} max={today} value={rodeOn} onChange={(e) => setRodeOn(e.target.value)} />
          </label>
          <p style={{ marginTop: 14, display: "flex", gap: 10 }}>
            <button className="btn main" onClick={send} disabled={busy}>
              {busy ? "Sending…" : "Add my ride"}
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
      {rode && !open && <ShareCard route={route} />}
      {queued > 0 && !msg && (
        <p className="dim" style={{ marginTop: 10 }}>
          Your ride is waiting for signal on this phone.
        </p>
      )}
    </div>
  );
}
