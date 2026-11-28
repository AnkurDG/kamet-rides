# Finding the best roads and best stretches on Instagram

Instagram is good for leads: what riders are riding now, and where. It is not a source of facts. Treat every post as a tip to check, then confirm by riding or on a map.

## Part 1: What to search

**Hashtags** (open each, then look at Reels and Top):
- Place and road: #tamhinighat #tamhini #mulshi #varandhaghat #bhorghat #malshejghat #pasarnighat #lavasaroad #sahyadri #konkanride
- Pune riders: #punebikers #punerides #punebikeride #puneridersclub #weekendride
- General India: #bestroadsinindia #indiaroadtrip #ghatroad #twistyroads #hairpinbend #motorcycleindia

**Locations:** search a place name (for example "Tamhini Ghat") and open the Location page. Posts tagged there are real rides on that road.

**Accounts:** local riding clubs, rider vlogs, tourism pages and homestays near the road. Open their Reels and Saved/Highlights.

**Read the comments.** Riders often name the exact road, turn or village there ("this is after Dongarwadi, before Kolad").

**What makes a good lead**
- Posted within the last 6 months (roads change, monsoon closures happen)
- The rider says where the stretch starts and ends
- Several different riders mention the same road
- Shows the road surface, not only the scenery

## Part 2: What to note for each lead

Copy this into a sheet, one row per road:

| Column | Example |
|---|---|
| Road name | Tamhini Ghat |
| Region and start | Pune to Mulshi to Tamhini |
| Best stretch from | Dongarwadi |
| Best stretch to | Foot of ghat |
| Length (km), if said | 12 |
| Why it is good | Hairpins, forest canopy |
| Surface and traffic | Smooth, weekend rush |
| Season or closures | Closed after landslide, July 2026 |
| Food and fuel on the way | Orchard Cafe after Tamhini |
| Danger | Moss on corners |
| Post date | 2026-10 |
| Link and @handle | |
| How sure (low, medium, high) | medium |

## Part 3: Prompt to turn what you collect into a clean list

Paste this into Claude, then paste your notes, captions or comments below it.

```
I am building a ride-route app for motorcyclists in India, starting with Pune. Below are captions, comments and notes I collected from Instagram posts. Each is a lead, not a fact.

For each road you can find, give me one entry with:
- road name and region
- the start and end villages of the full ride
- the "best stretch": where it starts and ends, and its length in km if anyone gave it
- why riders like it
- surface, traffic, season, closures and dangers that were mentioned
- food, fuel and stay places that were mentioned
- which of my notes support each point (quote the post link or handle I gave)
- confidence: low if only one post says it, medium if two or more independent riders agree, high if the posts agree and are recent
- what is missing or conflicting, and what I should check on a map or by riding

Rules:
- Use only what is in my notes. Do not add roads, places, distances or conditions from your own knowledge. Mark anything you add as "my guess".
- If two posts disagree, show both.
- If a place name is unclear, say so instead of picking one.
- Roads with fewer than two independent posts go in a separate "single-source" list.
- Finish with the 10 roads with the strongest support, ranked, with one line on why.

My notes:
[paste here]
```

## Part 4: Rules for using what you find

- Use posts to find roads, not as content. Do not repost or re-record someone's video.
- If you want to show someone's clip or photo in the app or in a reel, ask the rider first and credit them.
- Do not publish a "best stretch" you have not checked. Ride it, or compare it with a GPX file or map.
- Check the post date. A great ride in a dry January may be closed in July.
- Do not collect personal details of riders beyond their public handle.
