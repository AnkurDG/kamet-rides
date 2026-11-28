"use client";

import { useState } from "react";

export async function clearOffline() {
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (!reg?.active) return;
    await new Promise<void>((resolve) => {
      const ch = new MessageChannel();
      ch.port1.onmessage = () => resolve();
      reg.active!.postMessage({ type: "clear" }, [ch.port2]);
      setTimeout(resolve, 3000);
    });
  } catch {
    // Nothing saved, or no worker.
  }
}

export default function AccountActions(props: { waitlisted?: boolean; bike?: string; logoutOnly?: boolean }) {
  const [waitlisted, setWaitlisted] = useState(Boolean(props.waitlisted));
  const [bike, setBike] = useState(props.bike ?? "");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function logout() {
    setBusy(true);
    // Saved pages hold members-only content, so remove them from this phone.
    await clearOffline();
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    location.href = "/";
  }

  async function join() {
    setBusy(true);
    setMsg("");
    const res = await fetch("/api/waitlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bike }),
    }).catch(() => null);
    setBusy(false);
    if (res?.ok) {
      setWaitlisted(true);
      setMsg("You are on the list. We will email you when the season pass opens.");
    } else setMsg("Could not join right now. Try again.");
  }

  async function logoutAll() {
    setBusy(true);
    setMsg("");
    const res = await fetch("/api/auth/logout-all", { method: "POST" }).catch(() => null);
    if (!res?.ok) {
      setBusy(false);
      return setMsg("Could not log out everywhere. Try again.");
    }
    await clearOffline();
    location.href = "/";
  }

  if (props.logoutOnly)
    return (
      <div style={{ marginTop: 12, display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button className="btn" onClick={logout} disabled={busy}>
          Log out
        </button>
        <button className="btn" onClick={logoutAll} disabled={busy}>
          Log out everywhere
        </button>
        {msg && <p className="error" role="alert">{msg}</p>}
      </div>
    );

  return (
    <div style={{ marginTop: 12 }}>
      {waitlisted ? (
        <p className="ok">You are on the season pass waitlist.</p>
      ) : (
        <>
          <label className="field" style={{ marginTop: 0 }}>
            Your bike (optional)
            <input type="text" maxLength={60} value={bike} onChange={(e) => setBike(e.target.value)} placeholder="e.g. Himalayan 450" />
          </label>
          <button className="btn main" style={{ marginTop: 12 }} onClick={join} disabled={busy}>
            Join the waitlist
          </button>
        </>
      )}
      {msg && <p className="dim" style={{ marginTop: 8 }} role="status">{msg}</p>}
    </div>
  );
}
