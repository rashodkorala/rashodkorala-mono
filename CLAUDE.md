# CLAUDE.md — Codebase Guide for AI Agents

## Project Overview

pnpm monorepo with 3 Next.js apps and a small Worker that copies photos from Lightroom.
The CMS and portfolio share a Supabase (PostgreSQL) backend; the photo gallery reads the files that Worker stores in Cloudflare KV, and only its About text comes from Supabase.
Each app is built with [vinext](https://github.com/cloudflare/vinext) (Next.js API on Vite).
The portfolio and photos run as Cloudflare Workers on the free plan (10 ms CPU and 128 MB memory per request), so a page should be served from a cache or prebuilt files, not rendered per request.
The CMS is never deployed: run it locally with `pnpm dev:cms`; it edits the production Supabase project and revalidates the production portfolio.

## Quick Reference

| App | Path | Port | Framework | Purpose |
|-----|------|------|-----------|---------|
| CMS | `apps/cms` | 3000 | Next.js 16.5 API on vinext + React 19.3 | Content management dashboard (local only) |
| Photos | `apps/photos` | 3001 | Next.js 16.5 API on vinext + React 19.3 | Photo gallery |
| Portfolio | `apps/portfolio` | 3002 | Next.js 16.5 API on vinext + React 19.3 | Portfolio website |
| Lightroom sync | `apps/lightroom-sync` | 3003 | Plain Cloudflare Worker on Vite | Copies the Lightroom `Website` album to KV and serves it to the photo gallery at photo-files.rashodkorala.com |

## Commands

```bash
pnpm dev              # Run all apps (vite dev on workerd)
pnpm dev:cms          # CMS only (port 3000)
pnpm dev:portfolio    # Portfolio only (port 3002)
pnpm dev:photos       # Photos only (port 3001)
pnpm build            # Build all apps into .cloudflare/output
pnpm --filter <app> start   # Serve an app's built Worker locally (vite preview)
pnpm deploy:portfolio # Deploy a Worker (also deploy:photos; vinext-cloudflare deploy; needs `npx cf auth login`)
pnpm images           # Re-render icons and share cards after changing the mark or a card
pnpm lint             # Lint all apps
pnpm clean            # Remove build output
pnpm clean:all        # Remove build output + node_modules
```

## Tech Stack

- **Runtime:** Node.js 24 (`.nvmrc`; Next 16 needs 20.9+), pnpm 9.0.0
- **Framework:** Next.js 16 App Router API, built and served by vinext 1.4 on Vite 8, TypeScript 5
- **Hosting:** Cloudflare Workers (free plan): `rashodkorala-portfolio` serves www.rashodkorala.com and `rashodkorala-photos` serves photos.rashodkorala.com (custom domains in each `cloudflare.config.ts`). The CMS runs only on your machine.
- **DNS and email:** the `rashodkorala.com` zone is on Cloudflare. The apex is a Cloudflare redirect rule to www. Cloudflare Email Routing forwards hello@ to Gmail; every other address bounces.
- **Styling:** Tailwind CSS, Radix UI / shadcn/ui (CMS)
- **Database:** Supabase PostgreSQL with RLS
- **Auth:** Supabase Auth (email/password)
- **Analytics:** PostHog (portfolio and photos page views)
- **Other:** Framer Motion

## Architecture

```
rashodkorala-mono/
├── apps/
│   ├── cms/                    # CMS Dashboard
│   │   ├── app/
│   │   │   ├── api/            # API routes (projects, case study template)
│   │   │   ├── auth/           # Auth pages (login, forgot-password, confirm)
│   │   │   └── protected/      # Auth-required routes (dashboard, projects, satahan, about, cv, photos-about)
│   │   ├── components/         # UI component directories
│   │   ├── lib/
│   │   │   ├── actions/        # Server actions (projects, case-studies, page-content, lightroom-sync, notion, about, analytics)
│   │   │   ├── supabase/       # Server client + middleware
│   │   │   └── types/          # TypeScript types for all entities
│   │   └── middleware.ts       # Auth middleware protecting /protected/* routes
│   │
│   ├── photos/                 # Photo Gallery
│   │   ├── app/
│   │   │   └── actions/        # Server action: submitContactForm()
│   │   └── lib/photos.ts       # Reads photos.json from the lightroom-sync Worker
│   │
│   └── portfolio/              # Portfolio Site
│       ├── app/                # Pages: /, /contact, /cv (overview), /cv/full, /projects, /projects/[slug], /satahan, /satahan/[slug]
│       └── lib/supabase/       # Data layer: projects.ts, case-studies.ts, about.ts, cv.ts
│
├── packages/
│   ├── site-content/               # Shape and checks of CMS-edited content: CV, links, photos About
│   └── theView/                    # Shared markdown rendering package
│       ├── src/
│       │   ├── utils/             # renderMarkdown() utility
│       │   └── types.ts           # Shared TypeScript types
│       └── package.json
│
└── pnpm-workspace.yaml
```

## Database Tables

Active tables (8 total):
- `projects` — Portfolio projects (renamed from projects_archived); `position` is the order on the site, set by `set_project_order()`, and projects without one come first
- `page_content` — One JSON row per page the CMS edits as a whole (`cv`, `photos-about`); publicly readable, so a save is live. The `cv` row feeds both `/cv`, which shows featured entries with their bullets folded, and `/cv/full`, which shows everything
- `case_studies` — Case studies with inline `content_md` (no storage bucket for content); shown on the portfolio as Satahan entries (`kind` case_study|article|note: case studies and articles open on their cover, only case studies need role/timeline, and the cover is optional for every kind; listed newest `published_at` first, the old `entry_number` column is unused; optional `in_short`; `> [!margin] …` in markdown renders a margin note; `share_image_path` is the share card the CMS drew, see Images)
- `case_study_projects` — Junction table linking case_studies → projects
- `preview_tokens` — Short-lived (10 min) tokens the CMS creates for one entry; the portfolio exchanges them via the `preview_case_study(token)` security-definer function with the public key, so draft previews need no service-role key (public RLS only exposes published case_studies)
- `photos` — The 21 photos from before the Lightroom sync; nothing reads it, and it goes once Rashod confirms the deletion
- `about_profiles` — About page content; `social_links` are the links on the contact page, the CV and in the home page's JSON-LD
- `media_library` — Empty; nothing reads or writes it

## Storage

Single storage bucket: `media`

Folder structure within `media` bucket:
- `photography/` - Files of those 21 old photos; unused, deleted with the `photos` table
- `projects/media/` - Project logo, cover and photos/videos (stored as full public URLs)
- `case-studies/{slug}/cover/` - Case study cover image
- `case-studies/{slug}/assets/` - Case study gallery/inline images
- `case-studies/{slug}/before-after/` - Case study before/after images
- `case-studies/{slug}/share/` - The entry's 1200x630 share card, drawn by the CMS (`{hash}.png`, named in `share_image_path`)
- `about/avatar/` - About page portrait (stored as a full public URL)

CMS uploads go from the browser straight to the bucket with `uploadMedia()` (`apps/cms/lib/storage/upload-media.ts`), so no file passes through a server action (the CMS targets Cloudflare Workers, whose 128 MB memory and 10 ms CPU limits cannot carry file uploads).
Server actions receive only the new storage paths and accept them through `parseUploadedPath()` (`apps/cms/lib/storage/media.ts`), which allows only `{folder}/{uuid}.{ext}` in the folder that field expects.

**Important:** `content_md` (case study body) is stored inline in the DB, NOT in storage.

## Images

Favicons, Apple touch icons, the photos manifest icons, and both share cards are static PNGs in `apps/*/app` and `apps/photos/public`, rendered by `packages/brand/scripts/render-images.mjs` (satori + resvg on Node).
Don't bring back `next/og` routes for them: vinext draws those on every request, at 100-600 ms of Worker CPU.

Each published Satahan entry has its own share card (`packages/brand/src/entry-card.ts`): its title, kind and month, and its picture when it has one (`entryImage()` in `packages/site-content`).
The CMS draws it with `next/og` in `apps/cms/lib/share-card.ts` whenever an entry is saved or pulled from Notion, stores it in the `media` bucket, and sets `share_image_path`; the portfolio only puts that URL in `og:image`, and an entry without one shares the site card.
The file name hashes everything on the card, so after changing the layout raise `ENTRY_CARD_VERSION` and press "Refresh share images" on the CMS Satahan page.


`next/image` is not used for Supabase media: vinext's optimizer only reads local files and ignores custom loaders.
The gallery's photos come from Lightroom already sized, so `PhotoGallery.tsx` builds its srcset from the stored files and never uses `/img`.
Every other portfolio and photos image renders with `MediaImage` from `packages/image` (`@rashodkorala/image`), an `<img>` whose srcset points at the app's `/img` route (`app/img/route.ts`).
The route accepts only Supabase `media` bucket URLs and raster files in `/public`, at the widths in `MEDIA_WIDTHS` (384, 640, 1080, 1600, 2048), resizes through the Cloudflare Images binding, caches each format, and redirects to the original when a transform fails (including Images' 5,000 free unique transforms a month running out).
Keep the width list short: unique transforms are about stored images x widths.
The CMS renders plain `<img>` on purpose.

## Key Files by Concern

### Authentication & Authorization
- `apps/cms/middleware.ts` — Protects `/protected/*` routes
- `apps/cms/lib/supabase/server.ts` — SSR Supabase client
- `apps/cms/lib/supabase/middleware.ts` — Session management (uses `getClaims`)

### API Routes (CMS)
- `apps/cms/app/api/projects/route.ts` — GET published projects (queries `projects` table)
- `apps/cms/app/api/projects/[slug]/route.ts` — GET project by slug
- `apps/cms/app/auth/confirm/route.ts` — Email confirmation callback

### Server Actions (CMS)
- `apps/cms/lib/revalidate-portfolio.ts` — Server-side fetch to portfolio `/api/revalidate` after project/case-study mutations
- `apps/cms/lib/actions/projects.ts` — CRUD for projects table
- `apps/cms/lib/actions/case-studies.ts` — CRUD for case_studies table (content_md inline, cover/gallery stored as paths in media bucket)
- `apps/cms/lib/actions/notion.ts` — Import/pull Satahan entries from the Notion Writings database (`lib/notion/`): manual pulls, Notion owns the body and its mapped columns (Title, Slug, Kind, Summary, Role, Timeline, Tags, Stack); cover/project/status/slug stay CMS-owned (the CMS mirrors status onto the page's Status column on save, via `syncWritingStatus` in `lib/notion/client.ts`); images are re-hosted under `case-studies/{slug}/assets/notion-*` and the page cover under `case-studies/{slug}/cover/notion-cover-*` (it becomes `cover_path`; no Notion cover leaves the CMS cover alone), and each pull deletes `notion-*` copies the entry no longer uses; callouts become margin notes; `notion_body_hash` detects CMS body edits so a pull asks before overwriting
- `apps/cms/lib/actions/analytics.ts` — Dashboard analytics summary, read from PostHog with HogQL (`lib/posthog/`); there is no analytics table, and the dashboard shows the error when PostHog is not configured or a query fails
- `apps/cms/lib/actions/about.ts` — About page management, including the site's links
- `apps/cms/lib/actions/page-content.ts` — Reads and saves the CV and the photo site's About text, checked with the schemas in `packages/site-content` (the portfolio and photos check with the same ones when reading)

### Lightroom Sync
- `docs/lightroom-sync-plan.md` - The rules the sync must keep and what is left to build
- `apps/lightroom-sync/src/worker.ts` - `POST /sync`, `GET /status` (when the last sync ended and how; both need Bearer `LIGHTROOM_SYNC_SECRET`) and the hourly run; the `LightroomSync` Durable Object owns the Adobe sign-in and runs one pass at a time
- `apps/lightroom-sync/src/sync.ts` - Makes the published list match the album, 6 photos per pass because the free plan allows 50 outside requests per invocation and drawing the watermark on a file counts as one (local dev does not enforce that)
- `apps/lightroom-sync/src/store.ts` - The public `PHOTOS` KV namespace: `photos.json` plus `photos/{id}/{version}/{640,1280,2048}.jpg`; never put anything private in it. The sync reads its own list from the Durable Object, because KV can return an old one
- `apps/lightroom-sync/src/watermark.ts` - Draws "© Rashod Korala" on every file with the Images binding. Local dev calls the real service, because the local stand-in skips `.draw()` without an error. The mark is `src/watermark.png`, rendered by `pnpm images`; after changing it, raise `FILE_FORMAT` in `src/photo.ts` so every photo is copied again
- `apps/lightroom-sync/src/public-files.ts` - Serves those files without a secret; every other route needs one
- `apps/cms/lib/lightroom-sync.ts` - Reads the sync's status and the live photo counts for the dashboard; `lib/actions/lightroom-sync.ts` is the server action behind its Sync photos button
- `pnpm --filter @rashodkorala/lightroom-sync connect` - Signs in to Adobe and hands the sign-in to the Worker

### Portfolio Data Layer
- `apps/portfolio/app/api/revalidate/route.ts` — POST (Bearer `PORTFOLIO_REVALIDATE_SECRET`); one `revalidatePath("/", "layout")` clears every cached page
- `apps/portfolio/lib/supabase/projects.ts` — Queries `projects` table, in CMS order
- `apps/portfolio/lib/supabase/about.ts`, `cv.ts` — The About profile with the site's links, and the CV; both throw when they cannot be read, so ISR never caches a page without them
- `apps/portfolio/lib/supabase/case-studies.ts` — Queries `case_studies`, resolves cover_path → public URL
- Don't use `unstable_cache` in the portfolio: it needs a KV store, and every save then writes about 25 markers against the 1,000 KV writes a day the free plan shares with the photo sync (3 per new photo)

### Photos About Page
- `apps/photos/lib/about-text.ts` — The page is built with the text saved at deploy time, then the browser fetches the current text from Supabase, so a save shows without a deploy

### Configuration
- `apps/*/next.config.*` — Next config that vinext reads (redirects, rewrites, transpilePackages); no image settings, see Images
- `apps/*/vite.config.ts` — vinext + Cloudflare Vite plugin. The portfolio caches pages in Workers Cache (all pages are ISR, including `/`, and `/api/revalidate` clears them); a page with a `[slug]` needs `generateStaticParams` or it is never cached; photos prerenders every page into Static Assets
- `apps/*/cloudflare.config.ts` — Worker name, bindings (`ASSETS`, `IMAGES`) and declared secrets. Never exclude `/_next/static` with `!` in `runWorkerFirst`: a missing file would then be cached by browsers for a year
- Root `package.json` `pnpm.overrides` pins one `workerd`/`miniflare`: `cf` and `@cloudflare/vite-plugin` pin different builds, and pnpm then links the wrong binary
- `apps/cms/components.json` — shadcn/ui registry

## Environment Variables

`NEXT_PUBLIC_*` values (and `DITHERTOOL_URL`) are read at build time from `.env.local` or the build environment.
Every other value is a Worker secret, read through `process.env` at runtime (`.env.local` does not reach the Worker).
Locally they come from a gitignored `apps/<app>/.dev.vars`, but local dev passes a value into `process.env` only when `bindings.secret()` declares it in the app's `cloudflare.config.ts`; an undeclared value is silently unset.
The CMS is never deployed, so it declares every value it reads (all but the optional `POSTHOG_API_HOST`).
The deployed apps declare only secrets they cannot run without (today just the portfolio's `PORTFOLIO_REVALIDATE_SECRET`), because a declared secret blocks deploys while it has no value; their other secrets still reach `process.env` once uploaded, but not in local dev.
Upload secrets with `npx cf deploy --prebuilt --secrets-file <file>` after `pnpm build` (this also creates a new Worker), or `npx cf workers secrets update` on an existing one; plain redeploys keep them.

```
# Required (CMS, portfolio and photos)
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY

# CMS → Portfolio on-demand ISR (optional; omit locally if portfolio not reachable)
PORTFOLIO_REVALIDATE_URL          # the final URL, e.g. https://www.rashodkorala.com/api/revalidate; one that redirects (http, apex) loses the Bearer header and gets 401
PORTFOLIO_REVALIDATE_SECRET       # shared long random string (same value on CMS + portfolio)

# CMS ← Notion "Writings" database (optional; Import from Notion only shows when both are set)
NOTION_API_KEY                    # internal integration token; share the database with the integration
NOTION_WRITINGS_DATABASE_ID

# CMS → Lightroom sync (the Sync photos button)
LIGHTROOM_SYNC_URL                # the sync Worker's origin; http://localhost:3003 in local dev
LIGHTROOM_SYNC_SECRET             # shared long random string (same value on CMS + lightroom-sync)

# Lightroom sync (apps/lightroom-sync/.dev.vars; the connect command also reads the two values above)
LIGHTROOM_CLIENT_ID               # Adobe Developer Console OAuth Web App credential
LIGHTROOM_CLIENT_SECRET
ALERT_RECIPIENT                   # verified Email Routing address that gets the "sign in again" email

# CMS → Portfolio draft preview (optional)
PORTFOLIO_URL                     # overrides the preview origin, e.g. http://localhost:3002

# Portfolio (server-only; pair with CMS vars above for instant cache bust after publishes)
PORTFOLIO_REVALIDATE_SECRET
DITHERTOOL_URL                    # optional; dither tool deployment origin, proxied at /dithertool (build-time)

# Photos App (server-only)
CONTACT_FORM_KEY                  # Web3Forms access key

# Photos gallery (optional, build-time; defaults to https://photo-files.rashodkorala.com)
NEXT_PUBLIC_PHOTO_FILES_URL       # in .env.development.local, the local sync: http://localhost:3003

# Analytics
NEXT_PUBLIC_POSTHOG_KEY
NEXT_PUBLIC_POSTHOG_HOST

# CMS dashboard analytics (PostHog query API)
POSTHOG_PERSONAL_API_KEY          # personal API key with query read access
POSTHOG_PROJECT_ID
POSTHOG_API_HOST                  # optional; defaults to the US or EU app host that NEXT_PUBLIC_POSTHOG_HOST points at
```

## Database Patterns

- All tables use UUID primary keys (`gen_random_uuid()`)
- Row Level Security (RLS) enabled on all tables
- User isolation via `user_id` column + `auth.uid()` checks
- Only accounts in `private.cms_owners` can write, through restrictive policies that call `private.is_cms_owner()`; give every new table the same ones
- Snake_case in DB, camelCase in TypeScript (transform functions in actions)
- JSONB used for arrays: tags, skills, stack, gallery_paths, results, metrics, links
- `updated_at` auto-updated via trigger

## Conventions

- Server actions use `"use server"` directive, located in `lib/actions/`
- Types split into DB format (`*DB`) and app format, in `lib/types/`
- Components use shadcn/ui patterns with `cn()` for className merging
- Image optimization: AVIF/WebP formats, responsive sizes, 60s cache TTL
- Auth: Supabase SSR with cookie-based sessions, middleware enforces protected routes
- Shared packages: Use workspace packages (`packages/*`) for code shared across multiple apps
- Analytics: PostHog tracks page views on the portfolio and photos through `PostHogProvider` (`packages/posthog-next`), only on the host its `liveHost` prop names, so local and preview traffic is never sent; the CMS does not track, and its dashboard counts only www and photos — no custom analytics table
- Case study content: `content_md` stored directly in DB; use `renderMarkdown()` from `@rashodkorala/theView` to render it
- Media paths: case study cover/gallery images are stored as paths (not full URLs) in `cover_path` / `gallery_paths`; resolve via `supabase.storage.from('media').getPublicUrl(path)` before rendering
