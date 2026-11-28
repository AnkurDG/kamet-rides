"use client";

import { useEffect, useState } from "react";

function ask(msg: object): Promise<{ ok: boolean; error?: string; pages?: string[] }> {
  return navigator.serviceWorker.ready.then(
    (reg) =>
      new Promise((resolve) => {
        const ch = new MessageChannel();
        ch.port1.onmessage = (e) => resolve(e.data);
        reg.active?.postMessage(msg, [ch.port2]);
        setTimeout(() => resolve({ ok: false, error: "The offline worker did not answer." }), 20000);
      }),
  );
}

/** Stores this route page and the files it needs, so it opens with no network. */
export default function SaveOffline({ path, pass }: { path: string; pass: boolean }) {
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error" | "unsupported">("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!("serviceWorker" in navigator) || !("caches" in window)) return setState("unsupported");
    ask({ type: "list" }).then((r) => {
      if (r.pages?.includes(path)) setState("saved");
    });
  }, [path]);

  async function save() {
    setState("saving");
    setError("");
    const assets = performance
      .getEntriesByType("resource")
      .map((e) => e.name)
      .filter((u) => u.startsWith(location.origin + "/_next/static/"));
    const r = await ask({ type: "save", pages: [path], assets });
    if (r.ok) setState("saved");
    else {
      setError(r.error ?? "");
      setState("error");
    }
  }

  if (state === "unsupported") return <p className="dim">This browser cannot save pages for offline use.</p>;
  return (
    <div>
      <button className="btn main" onClick={save} disabled={state === "saving"}>
        {state === "saving" ? "Saving…" : state === "saved" ? "Saved ✓ Update offline copy" : "Save for offline"}
      </button>
      <p className="dim" style={{ marginTop: 8 }} role="status">
        {state === "saved"
          ? "This page opens without network on this phone. Open it once before you lose signal to be sure."
          : state === "error"
            ? `Could not save. ${error}`
            : pass
              ? "Saves this page, the road book and GPS to this phone. Do it at home on Wi-Fi."
              : "Saves this page to your phone, so it opens with no signal and you can still check in. Do it at home on Wi-Fi."}
      </p>
    </div>
  );
}
