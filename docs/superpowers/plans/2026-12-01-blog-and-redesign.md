# 2026-12-01 — Design pass + real blog

## Goal

Fix scale/weight/rhythm on the existing portfolio, then turn the notes system
into a proper blog with its own index, article pages, categories, tags, search,
reading time, related posts and prev/next.

## Current state (audited)

- Next.js 15 App Router, SSG, plain CSS (`app/globals.css`), TS strict.
- Content: `content/<category>/<file>.md` + `_category.md` metadata.
- `lib/content.ts` — list categories / notes / get note.
- `lib/markdown.ts` — unified + rehype-highlight + TOC.
- Routes: `/`, `/files/[category]/[slug]`, intercepting modal `@modal/(.)files/...`.
- Home sections: hero, ticker, about, toolkit, experience, projects, certs, lab, notes, contact.

## Problems found

1. Type scale is roughly half the target: section titles 32px, body 15px grey.
2. Several surfaces use 1px light borders and no shadow (`.skill__items li`,
   `.chip`, `.cert`), so they float.
3. Accent only appears inside the SOC chart.
4. Hero name tops out at 52px; three identical buttons.
5. Section padding 5.2rem; no visible boundary rhythm.
6. Projects are three equal cards; no feature.
7. Mobile scene hides the radar and keeps the chart.
8. `/files/...` + modal is not a blog: no index, search, categories, tags,
   reading time, related posts, prev/next.

## Plan

### A. Design system (first, per feedback)

- Tokens: `--bg #FFF8EF`, `--ink #282828`, `--muted #5A544C`,
  `--accent #FFA447`, `--line #E4DACA`, hard shadow `4px 4px 0 #282828`.
- Body 16px / 1.65, ink (not grey).
- Hero name `clamp(44px, 6.6vw, 72px)` in a ~12ch column.
- Section titles `clamp(30px, 4vw, 46px)`.
- Every card/button: 2px ink border, radius 0, hard shadow, no blur.
- Section padding `clamp(5rem, 9vw, 9rem)`, 1px boundary line.
- One tinted section (toolkit) using `--accent-soft`.
- Hero: one primary CV button, socials as small underlined links.

### B. Homepage structure

Hero → ticker → about → toolkit (6 fixed groups) → experience →
selected work (1 feature + grid) → certifications + training →
lab → latest notes (from blog) → contact.

### C. Blog

- `lib/content.ts`: `readingMinutes`, `PostMeta`, `listAllPosts`,
  `listTags`, `getAdjacent`, `getRelated`.
- `/blog` — index with client-side search + category/tag filters.
- `/blog/[category]/[slug]` — article + TOC + related + prev/next.
- `/category/[category]`, `/tag/[tag]` — static archives.
- Delete `/files/...`, `@modal/...`, `Overlay`, `NoteView`, `FileCard`,
  `CategorySection`, `Stamp` (superseded).
- Shared `PostCard`, `PostList`, `Article`.

### D. Motion

- `fromTo` + `clearProps`, 350ms, 16px, once, stagger 80ms.
- Stats count up in view.
- `MotionGate` pauses CSS animations when the panel/ticker/lab is off-screen.
- Mobile: radar + log only, chart dropped.

### E. Polish

- Sticky header with mobile menu.
- `metadataBase`, title template, per-page metadata, sitemap, robots.
- Tests for the new content helpers.
- Build, route check, responsive screenshots.

## Out of scope

- Inventing jobs, certs, projects or articles. Placeholders stay until real
  content is supplied; screenshots go in `public/work/`.
