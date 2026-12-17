# Lightroom to photos.rashodkorala.com

Status: approved by Rashod on 2026-12-16. Phases 1 to 3 are done and live, and phase 4 is done except deleting the old photos.

## Goal

Lightroom is the only place photos are managed, and the CMS keeps only a Sync button.
Adding a photo to one Lightroom album puts it on the site with one button press, with no exporting and no preview step.
Photos on the site must keep loading even when an image service or Adobe is down.

## What I found (2026-12-16)

- The Mac runs cloud Lightroom 10.0.1, and its library changed on 2026-12-13.
  The main Lightroom Classic catalog was last written in January 2026.
  I found no plugin support in cloud Lightroom, so the site has to pull from Adobe's API.
- The earlier loading problem was Vercel's image quota: it answered 402 for every new resize (commit `96af524`).
  Today `/img` resizes with Cloudflare Images on request, which also has a monthly quota, and falls back to the original file.
  The six newest photos all loaded through it when tested.
- Two photos are broken on the live site now: "Buddha Statue in Meditation" and "Traditional Drummers in Cultural Ceremony".
  Their rows point at a `photos` storage bucket that no longer exists, and their files are not in any other bucket.
- A failed database read shows visitors an empty gallery with no message, because `getPhotos()` returns an empty list on error.

## Decisions

| Topic | Decision | By |
| --- | --- | --- |
| Route | Lightroom to the photos site directly, with no photo management in the CMS | Rashod |
| Publishing | One Lightroom album named `Website` decides what is on the site | Rashod |
| Category | A Lightroom keyword sets it | Rashod |
| Titles and descriptions | Lightroom's title and caption only, with no AI | Rashod |
| The 21 current photos | Replaced after the first good sync, then deleted on a separate yes | Rashod |
| Image loading | Straight from Lightroom, then cached: see below | Rashod's goal, my design |
| Sync button | One press syncs the whole album, with no exporting and no preview | Rashod |
| Hourly run | The same sync also runs by itself every hour | Rashod |
| Watermark | A small "© Rashod Korala" at the bottom right of every photo file | Rashod |

## How it works

```
Lightroom album "Website" -> Adobe cloud -> sync job -> our photo storage -> photos.rashodkorala.com
```

1. A **Sync photos** button on the CMS dashboard starts a small Cloudflare Worker, `apps/lightroom-sync`, which reads the album from Adobe.
   The button shows what was added, updated and removed, or why the sync failed.
   The same Worker also runs every hour, so edits made away from the Mac go live too.
2. For each new or edited photo it downloads three finished JPEGs, with edits applied, at 640, 1280 and 2048 px on the long edge.
   Lightroom does the resizing.
   It then draws "© Rashod Korala" on each file with Cloudflare Images and removes any camera data.
   A browser downloads the same file it shows, so the name has to be in every file.
3. It stores them in Cloudflare KV, next to one list of the photos with their titles, captions and categories.
4. The same Worker serves the list and the files at `https://photo-files.rashodkorala.com`, with Cloudflare's cache in front of it.
   The gallery loads them from there, and browsers keep a photo for a year.

Nothing is resized when someone visits, so there is no image quota to run out of.
The photos site stops using Supabase.

The sync is its own Worker so the public site never holds the Adobe keys.

### Why the site keeps copies

Every Adobe image request needs a signed-in token, and caches drop files without warning.
If the site loaded photos live from Adobe, they would break whenever the sign-in had expired and the cache missed.
With copies, an expired sign-in only pauses new changes.

### Signing in to Adobe

Rashod runs one command on the Mac, signs in to Adobe in the browser, and the sign-in is handed to the sync Worker.
Phase 1 showed that Adobe lets this sign-in renew itself.
The renewal token lasts 14 days, and renewing returned the same token with the same end date.
Unless Adobe hands out a new one closer to that date, Rashod has to sign in again every 14 days.
When the sign-in stops working, the sync emails Rashod, and photos already on the site keep loading.

### Limits checked

Cloudflare's free plan allows 50 outside requests per run, so one run handles 6 photos.
Each photo takes six: three downloads from Adobe, and one for each file the name is drawn on.
The first live run with 12 photos failed on that limit, which local dev does not enforce.
The album is larger than that, so one button press makes as many runs as the album needs, each with its own allowance.
KV replaced R2 on 2026-12-16, because R2 needs a checkout that may ask for a card and Rashod does not want to pay.
KV's free plan holds 1 GB, and the 15 photos take 8.1 MB, so it fits about 1,800 photos.
It also allows 1,000 writes a day, which is about 330 new or re-edited photos.
Past a limit, Cloudflare refuses the request instead of charging.
All the sites share 100,000 free requests a day, and a first gallery visit takes about 16, so about 6,000 such visits a day fit.
KV can return a list up to a minute old, so the sync compares the album with its own exact copy of the list in the Durable Object.
The free plan allows 10 ms of CPU for a normal request, and serving a photo takes 1 to 3 ms.
Cloudflare Images is free for 5,000 new images a month, which is about 1,600 photos, and then refuses more instead of charging.
Copying 12 photos took up to 36 ms, but the copying runs in the Durable Object, which allows 30 seconds.

The stored JPEGs are larger than the AVIF files `/img` sends today, so phase 3 compares page weight.

## Rules

1. The site shows exactly the photos in the `Website` album as of the last finished sync.
2. A photo's categories are its keywords that match a site category: architecture, nature, street, travel, wildlife, night, abstract, or interior spaces.
   With no match, it appears only under All.
3. An empty title or caption in Lightroom stays empty on the site.
   File names are never shown as titles.
4. If reading the album fails or stops partway, nothing is removed.
5. An album that comes back empty never removes photos.
6. A photo is listed only after all three of its files are stored, and old files are deleted only after the list stops using them.
   Files of a photo removed from the album are deleted in the same sync, and the cache is cleared.
7. Re-editing a photo in Lightroom gives its files new names, so no cache can serve the old edit.
8. Running the same sync twice changes nothing the second time.
9. GPS coordinates and people's names from Lightroom are never stored or published.
10. Adobe keys and tokens live only in the sync Worker's private storage and the Mac's gitignored `.dev.vars`, and never reach logs or the public site.
11. A photo without the watermark is never stored or published.
    If drawing it fails, that photo keeps its last good version and the sync reports the failure.

## Phases

Each phase ends in a check, and phases 2 to 4 are each their own PR.

### 1. Prove Adobe lets us in

This is the main risk.
Adobe's docs say these APIs are for "entitled partner applications".
Community projects report that personal use works with a self-made credential, and that Adobe can restrict it at any time.

- Rashod creates the Adobe credential and the `Website` album.
- I write the sign-in command, list the album, and download one photo at all three sizes.

Result on 2026-12-16: Adobe allowed it.
The sign-in renewed itself, the album listed 15 photos, and the first one downloaded at 512 x 640, 1024 x 1280 and 1638 x 2048 (16, 59 and 164 KB).
The files carry no GPS position or camera details.
Titles read correctly from a real photo.
No photo has a caption or keyword yet, so reading those is still untested.

Check: the photo opens with its edits applied, its title, caption, keywords and edit time are readable, and we know whether the sign-in can renew itself.

If Adobe refuses, a command on the Mac reads a folder that Lightroom exports to and fills the same storage.
Publishing then takes an export step, but the site works the same.

### 2. The sync Worker

- The Sync photos button, hourly schedule, storage, the photo list, and the email when the sign-in stops working.
- The button's request carries a secret, so nobody else can start a sync.
- Tests for the rules against recorded Adobe responses with personal details removed.

Check: add, re-edit, re-keyword and remove a test photo in Lightroom, press the button, and see each change in storage, within the CPU limit.

Result on 2026-12-16, with the Worker running on the Mac against the real album: 15 photos and 45 files in 12 seconds, and a second sync changed nothing.
A revoked sign-in made four hourly runs fail and sent one alert, and signing in again recovered.
The Sync photos button ran that sync from the signed-in CMS.
Live on 2026-12-16: the first sync published 40 photos in 32 seconds, and the next one added 2 that had just joined the album.
Seven photos re-edited in Lightroom then reached the site through the Sync photos button, with new file names.
Still unchecked with real data: the alert email, category keywords, and removing a photo.

### 3. The gallery reads the new storage

- The gallery uses the three stored sizes.
- A failed read shows an error with a retry button instead of an empty gallery.

Check: every photo returns 200 on phone and desktop widths, with page weight compared before and after.

Result on 2026-12-16, on the Mac against the synced test storage: all 15 photos loaded, and the photo viewer, the failed-load message and its retry button worked.
The category filter worked with made-up categories, because no photo has a category keyword yet.
It stays hidden until one does, and lists only categories that have photos.
A photo averaged 51 KB on a laptop and 152 KB on a phone, against 60 KB and 170 KB on the old site.
Live on 2026-12-16: all 42 photos loaded on photos.rashodkorala.com at desktop and phone widths.

### 4. Remove photos from the CMS

- Keep only the Sync photos button.
- Delete the Photos page, its forms and actions, the AI photo analysis, the dashboard photo count, and `OPENAI_API_KEY`, which nothing else uses.
- Delete the bulk upload instructions and sample file that the photos site serves publicly.
- Rashod confirms, then I delete the 21 old photos, their files, and the `photos` table.
  This is the only part left.
- Update `CLAUDE.md` and the CMS README.

Check: lint and builds pass, no reference to the removed code is left, and the live gallery still loads.

Result on 2026-12-16: lint, type checks, builds and the sync tests pass, the remaining CMS pages load, and the Photos page is gone.
The bulk upload files left the live photos site on 2026-12-17.

### 5. Watermark and security

A separate agent audited the code and found no way from the public sites into Lightroom.

Result on 2026-12-17, live:

- All 158 photos carry the watermark at all three sizes, and no file holds camera data.
- Only accounts listed in `private.cms_owners` can change site content in Supabase.
  Before, any signed-up account could.
- `/img` no longer redirects to another site, and the contact form sends only its own four fields.
  The portfolio shares the `/img` code and gets the fix with its next deploy.
- Every rashodkorala.com address moves visitors from http to https.

Rashod still has to turn off new sign-ups in Supabase.

## Left out

- Showing photos in album order.
  The All view keeps its random shuffle.
