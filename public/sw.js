// Offline support. Route pages are stored only when a member taps "Save for offline".
// The /saved page and its files are stored at install, so the app always has somewhere to open.
// Everything else goes to the network first, so content stays fresh when there is signal.
const STATIC = "rr-static-v3";
const SAVED = "rr-saved-v3";
const SHELL = "rr-shell-v3";
const HOME = "/saved";

const isAsset = (path) => path.startsWith("/_next/static/") || path === "/icon.svg";

async function cacheAssets(urls) {
  const stat = await caches.open(STATIC);
  for (const a of urls) {
    const u = new URL(a, location.origin);
    if (u.origin !== location.origin || !isAsset(u.pathname)) continue;
    if (await stat.match(u.href)) continue;
    const res = await fetch(u.href);
    if (!res.ok) continue;
    await stat.put(u.href, res.clone());
    // Stylesheets point at the fonts.
    if (u.pathname.endsWith(".css")) {
      const refs = [...(await res.text()).matchAll(/url\(["']?([^"')]+)["']?\)/g)].map((m) => new URL(m[1], u.href).href);
      await cacheAssets(refs);
    }
  }
}

/** Every build file a page names, in its tags or in its data. */
const assetsIn = (html) => [...new Set((html.match(/static\/(?:chunks|css|media)\/[^"'\\\s)<>]+/g) || []).map((p) => `/_next/${p}`))];

async function cacheShell() {
  const res = await fetch(HOME, { credentials: "same-origin", cache: "no-store" });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${HOME}`);
  const html = await res.clone().text();
  await cacheAssets([...assetsIn(html), "/icon.svg"]);
  await (await caches.open(SHELL)).put(HOME, res);
}

self.addEventListener("install", (e) => {
  // A failed copy (a flaky network) must not stop the worker; it is tried again on the next visit to /saved.
  e.waitUntil(cacheShell().catch(() => {}).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("rr-") && ![STATIC, SAVED, SHELL].includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const offlinePage = () =>
  new Response(
    `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline</title>
<body style="background:#10141a;color:#eef2f6;font:16px/1.5 system-ui;padding:24px">
<h1 style="font-size:22px">No network</h1>
<p>This page was not saved for offline use. Pages you saved still open without network.</p>
<p><a style="color:#ff8a1f" href="/saved">Your saved routes</a></p></body>`,
    { headers: { "Content-Type": "text/html; charset=utf-8" }, status: 503 },
  );

const stored = async (name, path) => (await caches.open(name)).match(path, { ignoreSearch: true, ignoreVary: true });

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  // App files: network first (the browser's own HTTP cache keeps this cheap), cached copy when offline.
  // Not cache-first: in development the same URL can hold changed content.
  if (isAsset(url.pathname)) {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(STATIC).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req, { ignoreVary: true }).then((hit) => hit || Response.error())),
    );
    return;
  }

  // Pages: network first, then a saved copy, then the list of saved routes.
  if (req.mode === "navigate") {
    const page = fetch(req);
    if (url.pathname === HOME) e.waitUntil(page.then((res) => (res.ok ? cacheShell() : undefined)).catch(() => {}));
    e.respondWith(
      page.catch(async () => {
        const saved = await stored(SAVED, url.pathname);
        if (saved) return saved;
        const home = await stored(SHELL, HOME);
        if (!home) return offlinePage();
        return url.pathname === HOME ? home : Response.redirect(new URL(HOME, location.origin).href, 302);
      }),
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
          const assets = [...(msg.assets || [])];
          for (const p of msg.pages) {
            const res = await fetch(p, { credentials: "same-origin", cache: "no-store" });
            if (!res.ok) throw new Error(`HTTP ${res.status} for ${p}`);
            assets.push(...assetsIn(await res.clone().text()));
            await saved.put(new URL(p, location.origin).pathname, res);
          }
          await cacheAssets(assets);
          await cacheShell();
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
