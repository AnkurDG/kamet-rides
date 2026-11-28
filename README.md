# Kamet Rides

Curated riding routes around Pune. A rider picks a route, opens it in Google Maps to ride, checks in on the spot at the best stretch, collects a verified stamp in their passport and shares a ride card. Google does the navigation.

- 5 Pune routes are ridden by the founder. 5 more show as coming soon.
- Free: route maps, "Ride it in Google Maps", ride logs, check-ins, passport, ride cards, hazard reports.
- Season pass (coming soon; until payments exist, only `MEMBER_EMAILS`): offline road book, GPS panel, GPX and PDF.

Stack: Next.js 16 (App Router), React 19, TypeScript, Vitest. Upstash Redis in production, a JSON file in `.data/` locally. Resend for email codes, optional Google sign-in.

## Local setup

Node 22.

```
npm install
copy .env.example .env.local
npm run dev
```

Open http://localhost:3200. Without Resend, sign-in codes are printed in the server console.

```
npm run typecheck
npm test
npm run build
npm start
```

The offline worker and the installed-app behaviour are best checked with `npm run build` then `npm start`.

## Environment variables

| Name | Needed | What |
|---|---|---|
| `NEXT_PUBLIC_SITE_NAME` | no | Defaults to Kamet Rides |
| `NEXT_PUBLIC_SITE_URL` | production | Public address, no trailing slash. Used for links, sitemap, previews, Google sign-in |
| `NEXT_PUBLIC_CONTACT_EMAIL` | no | Shown on the privacy page; hidden when empty |
| `TOKEN_SECRET` | production | At least 32 random characters. Signs sessions |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | production | Storage. `KV_REST_API_URL` / `KV_REST_API_TOKEN` also work |
| `RESEND_API_KEY`, `EMAIL_FROM` | production | Sign-in codes |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | no | Google sign-in; the button is hidden until both are set |
| `ADMIN_EMAILS` | production | Who can open `/admin/reports` |
| `MEMBER_EMAILS` | no | Treated as season pass holders |
| `DATA_DIR` | no | Where the local JSON store lives |

`NEXT_PUBLIC_*` values are fixed at build time.

## Route data

`data/routes/*.json` is generated. See `scripts/README.md`:

```
python -I scripts/build_routes.py lavasa
```

After a rebuild:

- Checkpoints and the card drawing follow the route data automatically.
- If `via` changed in `scripts/routes.config.json`, copy it into `VIA` in `lib/gmaps.ts` (a test checks this).
- When a coming-soon route has been ridden, set `ridden: true` in `lib/catalog.ts`, add its `VIA` entry, and decide whether it joins `SEASON` in `lib/season.ts`. Update the tests.

## Where things are

| Topic | File |
|---|---|
| Check-in rule (300 m, 100 m accuracy, 14 days) | `lib/checkpoints.ts` |
| Stamps | `lib/stamps.ts` |
| Season challenge | `lib/season.ts` |
| Google Maps link | `lib/gmaps.ts` |
| Ride card and preview images | `lib/rideCard.tsx` |
| Offline worker | `public/sw.js` (bump the cache names when its behaviour changes) |
| Storage | `lib/store.ts` |
| Rate limits | `lib/config.ts` |

## Deploy

1. Push the repository to a private Git host.
2. Import it in Vercel.
3. Add the production environment variables above.
4. Add the domain, and set `NEXT_PUBLIC_SITE_URL` to it. Redeploy.
5. Work through `docs/launch-checklist.md`.
