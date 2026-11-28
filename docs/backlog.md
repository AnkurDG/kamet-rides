# Backlog: ideas and work not built yet

Saved 2026-11-27. Nothing here is in the app.

**Test before building any of it:** does a rider need it for this ride, on this road, even with no network?
**Order:** launch first, share with 20-30 riders, then build what they ask for.

## Before launch

- [ ] Ride and check 2-3 routes (all 10 are marked "not ground-checked"). The 5 from next-5.json were built from approximate research: confirm Thane via the old Kasara ghat (our line follows the main road), Amba Ghat access for two-wheelers, the Satara-Kaas best stretch, and the Alibaug-Murud road surface (one source, nothing recent)
- [ ] Fill fuel and food stops (mostly empty); mark the last pump before a long gap
- [ ] Record network dead zones, landmarks and dhabas
- [ ] Check Malshej distance (ours 116.5 km, research 150 km)
- [ ] Re-check closures before publishing
- [x] Name chosen: **Kamet Rides** (site renamed 2026-11-27)
- [ ] Backup names if Kamet Rides fails the checks (all showed free on .com, .in and .app on 2026-11-27, not guaranteed): Kamet Stretch, Kamet Trails, Kamet Atlas, Kamet Club, Kamet Riders, White Stretch, Snow Stretch, Summit Stretch, Snowcap Rides
- [ ] Buy kametrides.com and .in; check @kametrides on Instagram and YouTube; search "Kamet" on IP India trademark search (classes 9, 39, 42); keep clear of Royal Enfield names and images
- [ ] Rename and re-render the four reels (they still say "Ghatlines"; the intro says "ghats"), and re-record the voice lines
- [ ] Rename the test pages and the v2 and v3 copies, if they are kept
- [ ] Choose a design: original, `ride-routes-v2` (dark) or `ride-routes-v3` (Kamet snow, contrast not checked). v2 and v3 lack reports, check-ins and sharing
- [ ] Put the site online: Upstash, Resend, `TOKEN_SECRET`, `ADMIN_EMAILS`, `NEXT_PUBLIC_SITE_URL`
- [ ] Set up and test Google login (never tested)
- [ ] Get privacy and terms pages reviewed
- [ ] Commit the code (nothing is committed)
- [ ] Log your own rides so "From riders" is not empty
- [ ] Post reels (`reels/out/`: intro, zero bars, best stretch). Five Roads is built, not rendered; no music

## Pricing and payments (decide later)

- Amount of 300 to 400 mentioned; period and pricing to be worked out later
- The app currently shows Rs 99/month with a waitlist only
- Razorpay payments

## Stops on a route

Current recommendation: one list, **"Top stops on this road"**, up to 5 in total, food and spots mixed.

Alternative discussed: up to 5 each of food, stays and spots, in three tabs (up to 75 places across 5 routes; judged too much to maintain for now).

Per entry:
- Name, km from start, one line on why
- Food: veg / non-veg / both / Jain, what to order, opening time, price band, bike parking, toilet
- Spots: type, time needed, best season
- Date last checked; "visited by us" or "from research"

Rules:
- Fewer than 5 is fine; never pad a list
- Safe bike parking is a must
- No paying to be listed; label sponsored places separately
- Riders vote through check-ins; we decide changes
- Fuel and emergency stops do not count towards the 5
- Veg-only filter changes the road book and GPS "next food"
- Do not copy and store Google Places data (check its terms); use our own visits and rider input
- Works offline, shown as map pins

## Stays (only when there are overnight routes)

- Price band, safe bike parking, late check-in
- Possible income from commission or featured listings, labelled

## Ride plan ("A to B", on our routes only)

- Rider enters a start time; app suggests breakfast, fuel, lunch, halt, from our curated stops
- Works offline
- Not open A to B navigation

## Temple rides (separate category, not mixed into best roads)

Distances and road quality are from memory and need checking. A famous temple does not mean a good road.

| Trip | Rides |
|---|---|
| Half day to one day | Jejuri, Theur, Narayanpur, Bhimashankar |
| Long day or overnight | Shirdi, Pandharpur, Kolhapur, Trimbakeshwar |
| Two days or more | Ganpatipule, Tuljapur, Ashtavinayak loop |

Page extras: darshan timings, crowd days, bike parking, footwear and luggage counters, dress code.
Open question: which of these have we ridden?

## Verified rides: "Check in here" (agreed 2026-11-28, not built)

"I rode this" stays as a claim. A ride is verified only by checking in on the spot with GPS.

- Checkpoints per route: best-stretch start, best-stretch end, turn-back point
- The rider taps "Check in here" at a stop; the phone's GPS must be within about 300 m of a checkpoint
- Reject fixes with accuracy worse than about 100 m ("move to open sky and try again")
- The server re-checks the distance; the page's word is not trusted
- One verified check-in per route per day; a few routes per day at most
- No signal at the checkpoint: keep the position and time in the offline queue and send them later
- Claimed rides count for road reports and the basic share card. Verified rides unlock the "verified" card, badges and local legend
- Never give money-value rewards for claimed rides. Fake-GPS apps exist, so keep prizes small even for verified ones
- Privacy page must say check-ins send the rider's location
- Deferred: GPX or Strava track upload; automatic stamps from the phone app (phase 3)

## Limiting downloads (with payments)

- Two devices per account
- Monthly cap on GPX and PDF, such as 10
- Rider's email printed on each PDF
- Offline pack refresh every 30 days with a grace period; never lock a pack mid-ride
- Copying cannot be fully stopped; fresh hazards and road updates are the real protection

## Group and social

- Live "see each other on the ride": deferred (needs network, privacy duties, battery, safety)
  - Lighter version: a group with the same saved route, showing last known positions when signal returns
- Group-only hazard reports
- Rider community
- Riders suggest a route by sending a GPX; we check and publish (open uploads deferred)
- Photos on check-ins and route cards

## Community discussion

Riders talking about a ride. Today they can only add check-in tips and hazard reports.

1. **First:** a WhatsApp community, linked from the site as "Join the riders". No app work; shows what riders talk about. A WhatsApp group shows phone numbers to members; an announcement channel or Instagram broadcast channel exposes less.
2. **Later:** "Ask riders" on each route page, if the same road questions keep coming up. Short answers, approval before showing, old questions drop off, reply alerts needed.
3. **Not now:** a full forum (looks dead without many users, spam).

Think about before building:
- Daily time to read and approve posts
- Check Indian IT Rules duties for user posts (complaints contact, takedown timelines); applies to tips and hazard reports too, so check before launch
- No speed bragging or racing plans
- Needs network, so it is for before and after a ride
- Open question: road-condition questions, finding riding partners (needs the most care), or ride stories?

## Content and routes

- New route every month
- Road updates for members
- More routes from research: Velhe and Madhe Ghat, Panshet, Pawna, Kaas; Bhimashankar if the road proves good
- Reel timing advice from the design research, and an A/B test of dark and light reels
