// Offline support. Pages are stored only when a member taps "Save for offline".
// Everything else goes to the network first, so content stays fresh when there is signal.
const STATIC = "rr-static-v2";
const SAVED = "rr-saved-v2";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("rr-") && k !== STATIC && k !== SAVED).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const offlinePage = () =>
  new Response(
    `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline</title>
<body style="background:#10141a;color:#eef2f6;font:16px/1.5 system-ui;padding:24px">
<h1 style="font-size:22px">No network</h1>
<p>This page was not saved for offline use. Pages you saved still open without network.</p>
<p><a style="color:#ff8a1f" href="/account">Your saved routes</a></p></body>`,
    { headers: { "Content-Type": "text/html; charset=utf-8" }, status: 503 },
  );

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  // App files: network first (the browser's own HTTP cache keeps this cheap), cached copy when offline.
  // Not cache-first: in development the same URL can hold changed content.
  if (url.pathname.startsWith("/_next/static/") || url.pathname === "/icon.svg") {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(STATIC).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit || Response.error())),
    );
    return;
  }

  // Pages: network first, then a saved copy, then an offline notice.
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req).catch(async () => (await caches.open(SAVED).then((c) => c.match(url.pathname, { ignoreSearch: true }))) || offlinePage()),
    );
  }
});

self.addEventListener("message", (e) => {
  const port = e.ports[0];
  const msg = e.data || {};
  if (msg.type === "save" && Array.isArray(msg.pages)) {
    e.waitUntil(
      (async () => {
        try {
          const saved = await caches.open(SAVED);
          for (const p of msg.pages) {
            const res = await fetch(p, { credentials: "same-origin", cache: "no-store" });
            if (!res.ok) throw new Error(`HTTP ${res.status} for ${p}`);
            await saved.put(new URL(p, location.origin).pathname, res);
          }
          const stat = await caches.open(STATIC);
          for (const a of msg.assets || []) {
            const u = new URL(a, location.origin);
            if (u.origin !== location.origin || !(u.pathname.startsWith("/_next/static/") || u.pathname === "/icon.svg")) continue;
            if (!(await stat.match(u.href))) {
              const res = await fetch(u.href);
              if (res.ok) await stat.put(u.href, res);
            }
          }
          port?.postMessage({ ok: true });
        } catch (err) {
          port?.postMessage({ ok: false, error: String(err && err.message ? err.message : err) });
        }
      })(),
    );
  } else if (msg.type === "list") {
    e.waitUntil(
      caches
        .open(SAVED)
        .then((c) => c.keys())
        .then((keys) => port?.postMessage({ ok: true, pages: keys.map((k) => new URL(k.url).pathname) })),
    );
  } else if (msg.type === "clear") {
    e.waitUntil(caches.delete(SAVED).then(() => port?.postMessage({ ok: true })));
  }
});
