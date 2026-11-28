"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { checkFix, type Checkpoint } from "@/lib/checkpoints";
import { flush, submit, waiting } from "@/lib/offlineQueue";
import ShareCard from "./ShareCard";

const API = "/api/checkins/verify";

const position = (): Promise<GeolocationPosition | GeolocationPositionError | null> =>
  new Promise((resolve) => {
    if (!("geolocation" in navigator)) return resolve(null);
    navigator.geolocation.getCurrentPosition(resolve, resolve, { enableHighAccuracy: true, timeout: 30000, maximumAge: 10000 });
  });

/** One GPS fix at a checkpoint makes a verified stamp. With no signal it waits on the phone with its own time and place. */
export default function CheckInHere({ route, owner, checkpoints }: { route: string; owner: string | null; checkpoints: Checkpoint[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [queued, setQueued] = useState(0);
  const [verified, setVerified] = useState(false);

  useEffect(() => {
    if (!owner) return;
    const retry = () => flush(owner).then(() => setQueued(waiting(owner, API)));
    retry();
    addEventListener("online", retry);
    return () => removeEventListener("online", retry);
  }, [owner]);

  if (!owner) {
    return (
      <p className="dim">
        <a href={`/login?next=/routes/${route}`}>Log in</a> to check in on the road and collect a stamp.
      </p>
    );
  }

  async function checkIn() {
    if (!owner) return;
    setMsg(null);
    setVerified(false);
    setBusy("Finding you…");
    const done = (text: string, ok: boolean) => {
      setBusy("");
      setMsg({ text, ok });
    };
    const p = await position();
    if (!p || !("coords" in p)) {
      return done(p?.code === 1 ? "Location permission is off. Allow it for this site in your phone settings." : "No GPS fix. Move to open sky and try again.", false);
    }
    const fix = { lat: p.coords.latitude, lon: p.coords.longitude, accuracy: p.coords.accuracy, recordedAt: p.timestamp };
    // Say no straight away, even with no signal. The age check is left to the server.
    const here = checkFix(fix, checkpoints, fix.recordedAt);
    if (!here.ok) return done(here.error, false);
    setBusy("Checking in…");
    const res = await submit(API, owner, { route, ...fix });
    if (res.state === "refused") return done(res.error, false);
    if (res.state === "lost") return done("No signal, and this phone would not save it. Try again later.", false);
    if (res.state === "later") {
      setQueued(waiting(owner, API));
      return done("No signal. Your place and time are saved on this phone and send when you're back online.", true);
    }
    // A card made before this check-in would not carry the mark, so the button starts fresh.
    setVerified(true);
    done(res.data.already ? "Already checked in on this route that day. Your stamp is safe." : "Verified. The stamp is in your passport.", true);
    router.refresh();
  }

  return (
    <div>
      <button className="btn" onClick={checkIn} disabled={Boolean(busy)}>
        {busy || "Check in here"}
      </button>
      <p className="dim small" style={{ marginTop: 6 }}>
        Stop safely at the best stretch or the turn-back point, then tap. Your location is sent with the check-in.
      </p>
      {msg && (
        <p className={msg.ok ? "ok" : "error"} style={{ marginTop: 8 }} role="status">
          {msg.text}
        </p>
      )}
      {verified && <ShareCard route={route} />}
      {queued > 0 && !msg && <p className="dim" style={{ marginTop: 8 }}>A check-in is waiting for signal on this phone.</p>}
    </div>
  );
}
