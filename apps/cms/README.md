# CMS

The private dashboard for www.rashodkorala.com and photos.rashodkorala.com.
It runs only on this Mac and is never deployed, but it edits the live content.

## Run it

```bash
pnpm dev:cms
```

Open http://localhost:3000 and sign in.

## What is in it

- **Dashboard**: drafts and what each Satahan draft still needs, recent edits, the photo sync, and visitor numbers from PostHog.
- **Projects**: the work shown at `/projects`, in the order set here.
- **Satahan**: case studies, articles and notes shown at `/satahan`, written here or pulled from Notion.
- **About**: the name, intro and portrait on the home page, and the links on the contact page and CV.
- **CV**: everything at `/cv` except the name, place and email.
- **Photos About**: the words at photos.rashodkorala.com/about.

Photos are managed only in Lightroom.
The photos in the Lightroom album `Website` are copied to the photo site every hour, or at once with **Sync photos** on the dashboard.

## Settings

Public values go in `apps/cms/.env.local` and secrets in `apps/cms/.dev.vars`.
Both files are gitignored.
The root [CLAUDE.md](../../CLAUDE.md) lists every value, the database tables and the storage folders.

There is no sign-up page.
Only accounts listed in `private.cms_owners` in Supabase can change content.
