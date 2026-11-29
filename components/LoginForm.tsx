"use client";

import { useState } from "react";

type Mode = "code" | "password";

async function post(url: string, body: object): Promise<string | null> {
  try {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (res.ok) return null;
    const j = (await res.json().catch(() => ({}))) as { error?: string };
    return j.error ?? "Something went wrong. Try again.";
  } catch {
    return "No network. Connect and try again.";
  }
}

export default function LoginForm({ google, emailLogin, next }: { google: boolean; emailLogin: boolean; next: string }) {
  const [mode, setMode] = useState<Mode>("code");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [setPw, setSetPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  const done = () => {
    location.href = next;
  };

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setError("");
    setInfo("");
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  }

  const sendCode = () =>
    run(async () => {
      const err = await post("/api/auth/code", { email });
      if (err) return setError(err);
      setCodeSent(true);
      setInfo(`We sent a 6-digit code to ${email}. It works for 10 minutes.`);
    });

  const verify = () =>
    run(async () => {
      const err = await post("/api/auth/verify", { email, code, ...(setPw ? { password } : {}) });
      if (err) return setError(err);
      done();
    });

  const passwordLogin = () =>
    run(async () => {
      const err = await post("/api/auth/password", { email, password });
      if (err) return setError(err);
      done();
    });

  function switchMode(m: Mode) {
    setMode(m);
    setError("");
    setInfo("");
    setCodeSent(false);
    setSetPw(false);
  }

  if (!emailLogin) {
    return (
      <div className="card">
        <a className="btn main block" href="/api/auth/google">
          Continue with Google
        </a>
      </div>
    );
  }

  return (
    <div className="card">
      {google && (
        <>
          <a className="btn block" href="/api/auth/google">
            Continue with Google
          </a>
          <div className="divider">or with email</div>
        </>
      )}

      <div className="tabs" role="tablist">
        <button className="btn" role="tab" aria-selected={mode === "code"} onClick={() => switchMode("code")}>
          Email code
        </button>
        <button className="btn" role="tab" aria-selected={mode === "password"} onClick={() => switchMode("password")}>
          Password
        </button>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (mode === "password") passwordLogin();
          else if (!codeSent) sendCode();
          else verify();
        }}
      >
        <label className="field">
          Email
          <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} disabled={codeSent} />
        </label>

        {mode === "password" && (
          <label className="field">
            Password
            <input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
        )}

        {mode === "code" && codeSent && (
          <>
            <label className="field">
              6-digit code
              <input
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="\d{6}"
                maxLength={6}
                required
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              />
            </label>
            <label className="dim" style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 12 }}>
              <input type="checkbox" checked={setPw} onChange={(e) => setSetPw(e.target.checked)} />
              Also set a password for next time
            </label>
            {setPw && (
              <label className="field">
                New password (8+ characters)
                <input type="password" minLength={8} required autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
              </label>
            )}
          </>
        )}

        {error && <p className="error" style={{ marginTop: 12 }} role="alert">{error}</p>}
        {info && <p className="ok" style={{ marginTop: 12 }} role="status">{info}</p>}

        <button className="btn main block" style={{ marginTop: 16 }} disabled={busy}>
          {busy ? "Please wait…" : mode === "password" ? "Log in" : codeSent ? "Continue" : "Email me a code"}
        </button>
      </form>

      {mode === "code" && codeSent && (
        <p className="dim" style={{ marginTop: 12 }}>
          Wrong email or no code?{" "}
          <button className="btn" style={{ padding: "2px 8px" }} onClick={() => switchMode("code")}>
            Start again
          </button>
        </p>
      )}
      {mode === "password" && (
        <p className="dim" style={{ marginTop: 12 }}>
          New here or forgot your password? Use <b>Email code</b> and tick “set a password”.
        </p>
      )}
    </div>
  );
}
