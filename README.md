# SOC Notes

A SOC portfolio and technical blog. The public pages are server-rendered / ISR
from Neon Postgres, and the owner manages the whole site from a private `/admin`
CMS: notes, categories, tags, projects, experience, certifications, profile,
media and site settings.

## Stack

- **Next.js 16** (App Router, Turbopack), React 19, TypeScript.
- **Neon Postgres** through `pg` and `@vercel/functions` `attachDatabasePool`.
- **Neon Auth** (email/password, public sign-up disabled).
- **Neon Object Storage** (private `uploads` bucket, proxied through the app).
- **Neon Realtime** (authenticated SSE endpoint).
- **Neon Functions** (`hello` example function).
- **GSAP** for calm, stepped motion.
- **Zod** for every mutation.

## Routes

| Route | What it is |
| --- | --- |
| `/` | Portfolio: hero, about, toolkit, experience, selected work, certifications, lab, latest notes, contact |
| `/blog` | Article index with client-side search, category filter and tag filter |
| `/blog/[category]/[slug]` | Article: prose, sticky TOC, tags, related posts, previous/next |
| `/category/[category]` | Category archive (only categories with a published post) |
| `/tag/[tag]` | Tag archive (only tags on a published post) |
| `/sitemap.xml`, `/robots.txt`, `/search-index.json` | Generated from Postgres |
| `/admin/login` | Owner sign-in (no public registration) |
| `/admin` | Dashboard: counts, recent notes, quick links |
| `/admin/posts` | Notes list, filters, search, publish/unpublish/delete |
| `/admin/posts/new`, `/admin/posts/[id]` | Markdown editor, live preview, TOC, scheduling, SEO |
| `/admin/categories`, `/admin/tags` | Taxonomy |
| `/admin/projects`, `/admin/experience`, `/admin/certifications` | Portfolio rows |
| `/admin/profile`, `/admin/settings` | Singleton profile and site settings |
| `/admin/media` | Private uploads, alt text, delete |
| `/api/health`, `/api/health/storage` | Postgres and object-storage health |
| `/api/auth/[...path]` | Neon Auth proxy |
| `/api/admin/media/upload` | Authenticated, same-origin upload |
| `/api/media/[id]` | Public proxy for a private object |
| `/api/realtime/posts` | Authenticated realtime stream |

## Data and publishing

`db/schema.sql` creates the application tables: `posts`, `categories`, `tags`,
`post_tags`, `projects`, `experience`, `certifications`, `profile`,
`site_settings` and `media`. Neon Auth keeps its own tables.

- **Postgres is the public source of truth.** Markdown files in `content/` and
  `lib/profile.ts` are the seed and a readable backup.
- Public posts are visible when:
  - `status = 'published'` and `published_at <= now()`, or
  - `status = 'scheduled'` and `scheduled_for <= now()`.
- Drafts, unpublished posts and future scheduled posts return `404`.
- Empty categories and tags are hidden from the public site until a published
  post uses them. This avoids empty archive pages.
- Public pages use `revalidate = 60`; every CMS write calls `revalidatePath`
  so the change is visible immediately.
- Public URLs are unchanged: `/blog/<category>/<slug>`.

### Seeding from markdown

```bash
npm run db:migrate
npm run db:seed            # safe: existing rows are left alone
npm run db:seed -- --force # replace the seeded content
```

The seed imports categories, notes, projects, experience, certifications,
profile and settings. Re-running it after editing in the CMS does not overwrite
the editor's work unless `--force` is passed.

### Markdown backup format

```
content/
  windows-investigation/
    _category.md          # optional folder metadata
    some-note.md
    another-note.txt
```

- Every folder inside `content/` is a category.
- Notes live directly inside the category folder. No per-note subfolders.
- `_category.md` is metadata, not an article.
- Files starting with `.` are ignored; only `.md` and `.txt` are picked up.
- A category with no notes is hidden from the public site.

`_category.md`:

```yaml
---
title: Windows Investigation
description: One or two sentences shown under the heading.
accent: blue # orange | blue | green | red | slate
order: 1
---
```

An article:

```yaml
---
title: Logon Type 10
date: 2026-11-30
tags: [rdp, 4625]
note: One line shown on the card.
order: 2
dir: auto # rtl | ltr | auto
---
```

- `title` falls back to the first `#` heading, then the filename.
- `date` falls back to the file's modification time.
- `note` is the card excerpt. When missing, the first substantial paragraph is
  used.
- `tags` drive the tag filter, tag archives and article tag links. New tags are
  created from the post editor as well.
- `dir` defaults to `auto`, resolved by the first strong character.
- `.txt` files are shown as literal text, never parsed as markdown.
- Reading time is computed at 200 words per minute.

Markdown supports GFM tables, fenced code with syntax highlighting, and a table
of contents from `##` / `###` headings. HTML inside markdown is stripped.

Images can be uploaded in `/admin/media` and referenced by their
`/api/media/<id>` URL, or kept in `public/notes/<category>/` and referenced by
absolute path for legacy markdown:

```md
![timeline](/api/media/00000000-0000-0000-0000-000000000000)
![timeline](/notes/windows-investigation/timeline.png)
```

## Admin

- Sign in at `/admin/login`. Public registration is disabled at Neon Auth.
- `ADMIN_EMAILS` is a comma-separated allowlist. The signed-in user must also
  have the `admin` role.
- Every server action calls `requireAdmin()`. The upload route also checks
  `requireAdminApi()` and the request origin.
- The editor is CodeMirror with markdown highlighting, a live preview, a table
  of contents, automatic slugs, drafts, publish/unpublish, scheduling, excerpt,
  category, tags, cover image and SEO title/description.
- The media library stores files in the private `uploads` bucket. Uploads accept
  PNG, JPEG, WebP, GIF or PDF up to 10 MB. Public reads go through
  `/api/media/<id>`; deleting a row also deletes the object.
- The profile is a singleton JSON row. Projects, experience and certifications
  stay in their own tables and are merged in `getPublicProfile()`.

### Sign-out note

Sign-out clears the browser cookies and deletes the Neon Auth session row. Neon
Auth keeps a locally cached session JWT for roughly five minutes, so a replayed
old cookie can still authenticate during that window. Browser sign-out itself
works normally. If immediate replay rejection is required, add a server-side
session-table check to the admin guard.

## Setup

```bash
npm install
```

Pull the Neon branch environment into `.env.local` (the project was set up with
the Neon CLI; `neon env pull` / `neon deploy` both work):

```bash
neon env pull --file .env.local
```

Required environment variables:

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Pooled Postgres connection for the app |
| `DATABASE_URL_UNPOOLED` | Direct connection for migrations and seeding |
| `NEON_AUTH_BASE_URL` | Neon Auth endpoint |
| `NEON_AUTH_COOKIE_SECRET` | Neon Auth cookie signing secret |
| `NEON_REALTIME_SECRET` | Signs realtime queries |
| `AWS_REGION`, `AWS_ENDPOINT_URL_S3`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | Object Storage |
| `ADMIN_EMAILS` | Comma-separated admin allowlist |
| `NEXT_PUBLIC_SITE_URL` | Production origin for canonical URLs, sitemap and Open Graph (defaults to `https://example.com`) |
| `CONTENT_DIR` | Optional markdown root for seeding (defaults to `content/`) |

Then:

```bash
npm run db:migrate
npm run db:seed       # optional when starting from the markdown backup
npm run dev
```

Create the owner account in Neon Auth with public sign-ups disabled, set
`ADMIN_EMAILS` to that email, and make sure the user has the `admin` role.

## Commands

```bash
npm run dev          # local development
npm test             # unit tests (Vitest)
npm run lint         # tsc --noEmit
npm run build        # production build
npm start            # serve the production build
npm run db:migrate   # apply db/schema.sql
npm run db:seed      # seed from markdown and lib/profile.ts
npm run check:smoke  # HTTP auth, public pages and upload smoke test
npm run check:motion # desktop/mobile, reduced motion, CLS and long tasks
npm run check:editor # live preview, TOC and markdown highlighting
```

`check:smoke`, `check:motion` and `check:editor` expect the app to be running
(`npm start -- -p 3031` by default). The smoke and editor checks read
`ADMIN_TEST_EMAIL` / `ADMIN_TEST_PASSWORD` from the environment; no password is
stored in the repository. The browser checks need Playwright's Chromium once:

```bash
npx playwright install chromium
```

## Motion

- `components/Animations.tsx` runs the home-page GSAP timeline: a stepped intro
  for the hero and SOC panel, plus `ScrollTrigger` reveals for sections, cards
  and the footer.
- `components/PageMotion.tsx` adds a short route-aware entrance to the blog,
  article, category and tag pages. It does not run on `/admin`.
- Reveals are 16px, 360ms, `steps(5)`, staggered 80ms, and run once.
- Every reveal uses `clearProps`, so the final state is plain CSS and cannot
  stay stuck at `opacity: 0`. A safety timeout clears inline styles if the
  timeline is interrupted.
- Everything is wrapped in `gsap.matchMedia()` and only runs when
  `prefers-reduced-motion: no-preference`. With reduced motion (or no JS) the
  page renders fully visible.
- `components/MotionGate.tsx` pauses CSS animations inside the SOC panel, the
  ticker and the lab diagram while they are off-screen.

The SOC panel in `components/SocScene.tsx` is hand-built CSS and markup: a radar
sweep, blinking rack LEDs, an animated detection histogram and a live alert
stream. The ticker in `components/LogTicker.tsx` is a pure-CSS marquee. No
external images or demo assets are used.

## Design

- Background `#FFF8EF`, ink `#282828`, one accent `#FFA447`.
- Pixel display face for headings and labels; monospace for body and code.
- Zero radius. Every card and button is a 2px ink border with a hard, zero-blur
  offset shadow.
- Sections are separated by 1px rules and 120–160px of vertical padding.

## Deploy

Vercel, zero config. Build command `npm run build`, output `.next`.

Current deployment:

- GitHub: <https://github.com/Zeus0x01/soc-portfolio>
- Production: <https://soc-portfolio-sigma.vercel.app>
- Vercel project: `soc-portfolio` (connected to `main`; pushes deploy to
  production automatically)

1. Create the Neon project and branch, then pull its env vars into the Vercel
   project (or `.env.local` for a local production run).
2. Run `npm run db:migrate` and, if needed, `npm run db:seed`.
3. Create the owner user in Neon Auth and set `ADMIN_EMAILS`.
4. Add the production origin to Neon Auth trusted domains, or sign-in returns
   `INVALID_ORIGIN`:

   ```bash
   neon neon-auth domain add https://soc-portfolio-sigma.vercel.app
   neon neon-auth domain list
   ```

5. Set `NEXT_PUBLIC_SITE_URL` to the production origin so canonical URLs,
   Open Graph, `sitemap.xml` and `robots.txt` point at the real domain.
6. Keep the `uploads` bucket private; public reads go through `/api/media/<id>`.

## Known limitations and content gaps

- The profile, experience, certifications and projects still contain the
  original placeholder copy. Edit them in `/admin/profile`,
  `/admin/experience`, `/admin/certifications` and `/admin/projects`.
- The tags table is empty until a note has tags. Add tags in the post editor;
  empty tags are hidden publicly.
- Project body markdown and post cover images are stored in the CMS, but the
  current public templates use the project summary/tags/link and do not render a
  project detail page or an article hero cover. Add the corresponding public UI
  if those fields should be visible.
- The Neon AI Gateway `/v1/models` endpoint works, but completions return `403`
  until the account is on a paid plan. No app feature depends on completions.
- `npm audit` reports dev-only advisories in `vitest` / `tinypool`; fixing them
  requires a breaking Vitest upgrade.
