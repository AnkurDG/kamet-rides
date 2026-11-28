# Launch checklist (owner)

Do these in order. Nothing here is done by the code.

## Accounts and settings

- [ ] Check the name (trademark search, Instagram and YouTube handles), then buy the domain
- [ ] Vercel project. The Hobby plan is for non-commercial use only: move to Pro before taking any payment
- [ ] Upstash Redis database: `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`
- [ ] Resend with your own domain verified (DNS records): `RESEND_API_KEY`, `EMAIL_FROM`. Without this nobody can sign in
- [ ] Google OAuth client (optional). Authorised redirect URI: `https://YOUR-DOMAIN/api/auth/google/callback`. Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`
- [ ] `TOKEN_SECRET`: at least 32 random characters, new for production
- [ ] `ADMIN_EMAILS`: your email
- [ ] `MEMBER_EMAILS`: your email, so you can use the offline pack and GPS panel
- [ ] `NEXT_PUBLIC_CONTACT_EMAIL`: an address you read
- [ ] `NEXT_PUBLIC_SITE_URL`: the live address, then redeploy

## Before telling anyone

- [ ] Have the privacy and terms pages reviewed (both still say "Draft, not yet reviewed")
- [ ] Check the five ridden routes' facts: closures, hazards, rules. Fuel, food and no-signal notes are still to be added
- [ ] Open each "Ride it in Google Maps" link on your phone and confirm Google follows your road. Google can still choose its own way between waypoints
- [ ] On the road or on a map, confirm each route's three checkpoints are places a rider can stop safely (best stretch start and end, turn-back point)
- [ ] Share a route link on WhatsApp and check the preview picture

## Test ride on Tamhini, using only the live site

- [ ] At home: open the live site on your phone, sign in, add it to the home screen, save Tamhini for offline
- [ ] Turn on airplane mode, open the installed app: the saved list and Tamhini open
- [ ] Download Google's offline map of the area
- [ ] Start "Ride it in Google Maps"
- [ ] At the best stretch, stop safely and tap "Check in here". With no signal, keep the page open
- [ ] Back in signal: the stamp appears in your passport
- [ ] Share the ride card to yourself
- [ ] Report one real hazard, approve it at `/admin/reports`
