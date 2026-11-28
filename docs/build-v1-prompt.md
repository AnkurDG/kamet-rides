# Build prompt: Kamet Rides first live version (code only)

Project: `C:\Projects\ride-routes` (Next.js 16 App Router, React 19, TypeScript, Vitest; Upstash Redis in production or a local JSON store in `.data/store.json`; Resend email; Google OAuth; signed `sid` cookie). Read `docs/backlog.md` and `scripts/README.md` first. A full copy of the code before any changes is in `C:\Projects\ride-routes-backup-before-audit`.

Goal: finish all the code for the first version that can go live today. The owner's ride notes (fuel, food, no-signal spots) come later and are NOT part of this task. No payments. Do not deploy, push, or create any online accounts.

## Product in one line
Curated riding routes in Maharashtra. A rider finds a route, opens it in Google Maps to ride, checks in on the spot at the best stretch, collects a verified stamp in their passport and shares a ride card. Navigation is Google's; Kamet Rides is the plan, the stamps and the card.

## Ground rules
- Start with `git init`, a sensible `.gitignore` check (never commit `.env*.local` or `.data/`), and a baseline commit. Commit after each section below with a clear message.
- Do not touch `C:\Projects\ride-routes-v2`, `ride-routes-v3`, `ride-3d-test` or `reels/`.
- Plain, short English in the UI. No emojis in code or copy, except existing ones you are replacing.
- Keep the 3D ride view and the existing offline saving, road book, GPX and PDF.
- Use only test emails (`member@example.test`, `admin@example.test` from `.env.local`). In dev, login codes print in the server log.

## 1. Fix confirmed bugs
1. Hazard `kind` check in `app/api/reports/route.ts` uses `kind in REPORT_KINDS`, so `"toString"` is accepted and crashes `/admin/reports` (reproduced). Use `Object.hasOwn`, add an `isReportKind` helper in `lib/reportKinds.ts`, and make label lookups fall back safely.
2. GPS silently stops after "I rode this": `RideCheckin` calls `router.refresh()`, the route page builds new `hazards`/`gps` arrays, `RouteMap`'s effect re-runs, its cleanup clears the GPS watch, but the button still says "Stop GPS" (reproduced). Make GPS state survive re-renders (stable props or refs, split the effect), and never leave the button lying.
3. Lost updates: reports and check-ins are each stored as one array per route (read-modify-write). Add hash methods to `Store` (`hget`, `hgetall`, `hset`, `hsetnx`, `hdel`) for both the Upstash and file stores, store one field per report / per rider. Report ids come from an HMAC of user id + client id so offline retries dedupe. Make `incr` set its expiry atomically (Upstash `multi`: `set nx ex` then `incr`). There is no production data to migrate.
4. Installed app opened offline dead-ends: manifest `start_url` is `/account`, which is never cached. Add a `/saved` page that lists routes saved on this phone (ask the service worker), precache it in `public/sw.js`, make it the offline fallback, and set `start_url` to `/saved`. Bump cache names.
5. Rate limits keyed only by email let anyone lock a rider out (`lib/codes.ts` code checks, `app/api/auth/password/route.ts`). Key by email + IP, with a higher per-email cap as a backstop.
6. Sessions cannot be revoked. Add `sessionVersion` to the user; put it in the cookie; bump it when a password is set or on "Log out everywhere" (add that button on the account page).
7. Road book says "Coming back, read it bottom to top" but the turns are outbound-only (left/right would be wrong). Replace with honest text: turns are for the way out; on the way back follow the village chain in reverse.
8. Add PNG icons (192, 512, apple touch icon), for example with Next `app/icon.tsx` / `app/apple-icon.tsx`, and list them in the manifest.
9. Keep the screen awake while GPS runs (Wake Lock API, released on stop), with a short note that GPS needs the screen on.
10. Security headers in `next.config.ts`: add HSTS (production only) and a CSP with at least `frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'`. Check nothing breaks (fonts, Google sign-in redirect, inline styles).

## 2. Honest copy
- Landing page: remove "Routes picked by riders"; say the routes are ridden by the founder. Remove "Rider community" and "Road updates and new routes every month" from pricing.
- Replace "Rs 99 / month" everywhere (`PRICE_INR` uses) with "Season pass, coming soon" and keep the waitlist.
- Privacy page: location is sent when a rider reports a hazard or checks in (and is stored with it). Show `NEXT_PUBLIC_CONTACT_EMAIL`, or hide the sentence if unset; add a self-serve "Delete my account" on the account page that removes the user, their check-ins, stamps and pending reports (approved hazards stay, without the user id).
- "Next fuel" GPS line: if a route has no fuel data, say "Fuel stops not listed yet" instead of implying none exist.

## 3. Ridden routes and "coming soon"
- Add `ridden: boolean` to route metadata. The 5 Pune routes (`kharadi-tamhini-ghat`, `lavasa`, `varandha-ghat`, `malshej-ghat`, `mahabaleshwar`) are ridden by the founder: show a "Ridden by us" label instead of "Draft: not ground-checked".
- The other 5 are "Coming soon": card shown dimmed with title, region and the label, no link to a full page; their route URLs show a short coming-soon page (or 404). Update `tests/core.test.ts` accordingly.

## 4. "Ride it in Google Maps"
- Free for everyone, a main button on each ridden route page and card.
- Build a Google Maps URL: `https://www.google.com/maps/dir/?api=1&origin=..&destination=..&waypoints=..&travelmode=two-wheeler&dir_action=navigate`. No API key.
- Waypoints: up to 3 (mobile browsers allow 3), as `lat,lon`, chosen to force our road: use the `via` points from `scripts/routes.config.json` (copy them into the route JSON or a small TS table) plus the best-stretch start. Drop extras sensibly. Unit-test the URL builder.
- Small note under it: "Download Google's offline map of the area before you go."

## 5. Verified check-ins ("Check in here")
Spec is in `docs/backlog.md` under "Verified rides". Summary:
- Checkpoints per ridden route: best-stretch start, best-stretch end, turn-back point (compute with `pointAtKm`).
- Button "Check in here" on the route page for signed-in riders. Get one GPS fix; reject accuracy worse than 100 m ("Move to open sky and try again").
- `POST /api/checkins/verify` with route, lat, lon, accuracy, recordedAt. Server recomputes the distance; valid if within 300 m of a checkpoint; recordedAt within 14 days and not in the future. One verified check-in per rider per route per day; rate-limit per user.
- No signal: queue it with the existing `lib/offlineQueue.ts`, keeping the original position and time.
- Store stamps per rider (hash `stamps:<userId>`, field = route): first verified date, verified count, last verified date. "I rode this" stays a claim.
- Tests for the distance rule, accuracy rule, daily limit and date window.

## 6. Passport and season challenge
- `/passport` (signed in): the 5 ridden routes, each shown as not ridden / claimed / verified with dates and counts.
- One season challenge: "All 5 Pune routes before 31 March 2027" (constants in one place), progress counts verified stamps only, badge shown when complete.
- Link from header (when signed in) and from the account page.

## 7. Ride card image
- `GET /api/card/[slug]` returns a 1080x1350 PNG via `next/og` `ImageResponse`: Kamet Rides name, route title, best stretch name and km, the route line drawn from geometry with the stretch highlighted, date, the rider's bike (from waitlist bike if set), and a "Verified ride" mark only if the rider has a verified stamp for that route (else "Ride card").
- Share button: Web Share with the image file where supported, otherwise download. Available after "I rode this" or a verified check-in, and on the passport.
- Reuse the same generator for per-route Open Graph images (`opengraph-image`) so WhatsApp links show a picture.

## 8. Launch basics
- `app/robots.ts`, `app/sitemap.ts` (ridden routes only), `app/not-found.tsx`, `app/error.tsx`.
- `README.md`: what the app is, local setup, env vars, how to rebuild route data, deploy steps.
- `.env.example`: add anything new; remove `PRICE_INR` if unused.
- `docs/launch-checklist.md` for the owner: buy domain, Vercel (Hobby is non-commercial only; Pro before payments), Upstash, Resend with a verified domain, Google OAuth redirect URI, `TOKEN_SECRET`, `ADMIN_EMAILS`, contact email, then a test ride on Tamhini using only the live site.

## Done means
- `npx tsc --noEmit`, `npx vitest run` and `npx next build` all pass.
- Verified in the browser with the "Ride Routes" preview (port 3200) at phone width: landing, routes list with coming-soon cards, a ridden route page, Google Maps link opens correctly, check-in with a mocked geolocation (inside 300 m passes, outside fails, bad accuracy fails), passport and challenge progress, ride card image renders, GPS keeps running after "I rode this", `/admin/reports` survives a `toString` report, `/saved` works with the server stopped after saving a route (use a production build for the offline test; remove any temporary preview config afterwards).
- Restore `.data/store.json` to how it was before testing (copy it first).
- A short report: what changed per section, anything skipped and why, and what the owner must do before going live.
