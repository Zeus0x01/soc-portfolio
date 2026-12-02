# SOC Portfolio + Notes — Design

Date: 2026-11-30
Status: implemented. Visual direction revised after reviewing the reference site:
pixel/8-bit case-file, not paper/manila.

## Intent

A single static site that is both a portfolio and a working notebook. A visitor
lands on the portfolio, scrolls, and discovers the owner's investigation notes
grouped by category. Notes are authored as plain `.md` / `.txt` files and are
rendered automatically — the owner never writes HTML, never maintains a manifest,
never copies content into a CMS.

## Goals

- Hero/portfolio first; categories and file cards revealed on scroll.
- Dropping a file into `content/<category>/` makes it appear after rebuild.
- Markdown rendering with GFM tables, syntax-highlighted code, heading anchors,
  and a table of contents.
- Clicking a card opens the note as an overlay with a shareable URL.
- Categories are derived from folders. No config to edit, no manifest.
- The visual language follows the reference: cream `#FFF7F1` paper, ink
  `#282828`, a single pixel display face (Silkscreen), monospace body, zero
  border radius, 2px borders, hard offset shadows, pixel folder cards, dashed
  rules. Not a generic dark "cyber" dashboard.

## Non-goals

- No runtime upload, no database, no auth, no admin panel.
- No comments, no likes, no analytics dashboards.
- No CMS integration (Keystatic/Decap) in v1.
- No i18n framework in v1. Site chrome, navigation and metadata are English and
  LTR. Note bodies may mix Arabic and English freely; direction is resolved per
  file and per block, not by translating the interface.

## Anti-goals

- Purple gradients, glassmorphism, generic shield/lock iconography, 3D blobs,
  centered hero with two CTA buttons, copy like "elevate your security posture".
- A file tree the owner has to keep in sync by hand.
- Client-side markdown fetching that hides content from crawlers.

## Constraints

- Node 22, npm 10, git 2.40 available on the author's machine.
- Static hosting target: Vercel (free tier). No server runtime required at request
  time; all pages statically generated.
- Content is author-owned and trusted, but rendering must still not allow raw
  HTML injection from file contents without an explicit opt-in.

## Approaches considered

| Option | Verdict |
|---|---|
| Astro | Works, lighter JS. Rejected: the owner expects interactive SOC widgets later and asked for Next. |
| Next.js App Router | **Chosen.** `fs` discovery at build, intercepting routes for the modal, room to grow. |
| Plain HTML + marked.js | Rejected: no directory listing without a manifest, weak SEO. |

## Content model

```
content/
├─ windows-investigation/
│  ├─ _category.md          # optional metadata
│  ├─ event-logs-4624.md
│  └─ persistence-ch07.md
├─ network/
│  ├─ _category.md
│  └─ dns-tunneling.md
└─ malware/
   └─ ...
```

Rules:

- A directory under `content/` is a category. Directory name is the fallback
  title; `_category.md` frontmatter can override `title`, `description`,
  `accent`, `order`.
- Files sit directly inside the category directory. No per-file folders.
- Supported extensions: `.md`, `.txt`. `.txt` is rendered as plain text inside a
  `<pre>` block, not parsed as markdown.
- Per-file frontmatter (all optional): `title`, `date`, `tags`, `note`,
  `order`. Missing `title` falls back to a slug-to-title transform of the
  filename. Missing `date` falls back to file mtime.
- `_category.md` and dotfiles are excluded from the file list.
- Empty categories are hidden.

## Routes

| Route | Purpose |
|---|---|
| `/` | Hero + all categories + cards. Server component, statically generated. |
| `/files/[category]/[slug]` | Full page for one note. Direct links, SEO, print. |
| `@modal/(.)files/[category]/[slug]` | Intercepting route rendering the same note inside an overlay when navigating from `/`. |

Deep links and refreshes land on the full page; in-app clicks open the overlay.

## Rendering pipeline

`gray-matter` for frontmatter → `unified` with `remark-parse`, `remark-gfm`,
`remark-rehype`, `rehype-slug`, `rehype-autolink-headings`, `rehype-highlight`,
`rehype-stringify`. Runs on the server only. TOC is extracted from heading nodes
before serialization. No `dangerouslySetInnerHTML` on untrusted input; the HTML
is produced by the pipeline from author-owned files, and `rehype-sanitize` runs
with a schema that preserves highlight classes.

## Design system — "Evidence Locker"

Tokens (CSS custom properties, one source of truth):

- `--paper: #F4EFE6`, `--paper-deep: #E8DFCF`
- `--ink: #17150F`, `--ink-soft: #4A4438`
- `--stamp: #B23A2E` (redaction/status), `--folder: #D9C7A7`
- `--rule: #C9BFA9` (hairlines)

Type:

- Display / stamps: `Courier Prime` (700) — typewriter, slightly imperfect.
- Body: `Source Serif 4` — comfortable for long reads.
- Meta, labels, code: `IBM Plex Mono`.
- Pixel accent (badges only): `Silkscreen`.

Components: torn-paper section dividers, manila folder cards with a tab, stamp
badges (`TRUE POSITIVE`, `CONTAINED`, `CH.07`), hash strings as micro-copy
decoration, hand-drawn arrow SVGs. Paper grain via a single tiled SVG at low
opacity, not a heavy texture image.

Motion: one idle pixel sprite in the hero; cards fade/translate in once via
`IntersectionObserver`. All motion disabled under
`prefers-reduced-motion: reduce`.

## Language and direction

- Site chrome, navigation, labels and metadata are **English, LTR**. The
  document `lang="en"` and `dir="ltr"`.
- Note bodies may mix Arabic and English. Direction is resolved per file, not
  per site: optional `dir: rtl | ltr | auto` frontmatter, default `auto`, which
  picks the direction from the first strong character of the rendered text.
- Every block element inside a note carries `dir="auto"`. Inline code, links and
  Latin technical terms get `unicode-bidi: isolate` so an English token inside an
  Arabic paragraph does not reorder the line.
- Fonts: Arabic body `IBM Plex Sans Arabic`, Arabic display/stamps
  `Noto Kufi Arabic`. Latin body `Source Serif 4`, Latin display `Courier Prime`,
  mono/code `IBM Plex Mono`, pixel badges `Silkscreen`. Code blocks are always
  LTR.
- The TOC and all UI affordances stay English and LTR even inside an RTL note.

## Decisions settled after builder check

| Topic | Decision |
|---|---|
| Stamps | Optional `stamp` frontmatter, free short text. `CH.07` is an example value, not a series feature. |
| Hash labels | Real SHA-256 of the file bytes, computed at build, rendered as a monospace micro-label. |
| Images | Live under `public/notes/<category>/`, referenced from markdown by absolute path `/notes/<category>/<file>`. |
| Default order | `order` ascending when present; otherwise `date` descending; otherwise title ascending. Categories: `order` ascending, then title. |
| Slugs | Unicode preserved, percent-encoded in URLs. Two files resolving to the same slug fail the build naming both paths. |
| Raw HTML | Not supported in v1. `rehype-sanitize` always runs. |
| `accent` | Enum of five named accents defined in the design system. Any other value fails the build. |
| `tags` / `note` | `tags` render as chips, not filterable in v1. `note` is a one-line excerpt on the card. |
| Existing notes | Copied (originals untouched) into `content/windows-investigation/`. Title falls back to the first `#` heading, then the filename. |

## Coding principles

- TypeScript `strict`; no `any`; discriminated unions for content kinds.
- `lib/` holds pure, testable functions (`listCategories`, `listFiles`,
  `renderMarkdown`, `slugify`). No React imports there.
- Components are presentational and small; one responsibility per file; no god
  components.
- No premature abstraction: three similar lines beat a speculative helper.
- Errors: a malformed frontmatter block fails the build with the file path in the
  message, rather than rendering a broken page.
- Accessibility: semantic landmarks, visible focus rings, `Esc` closes the
  overlay, focus trap and `aria-modal`, alt text required on images.
- Performance: static output, no client JS beyond the overlay and scroll reveal;
  fonts subset and preloaded; no layout shift.

## Tests

- Vitest unit tests for `lib/content.ts` (discovery, fallback titles, `.txt`
  handling, exclusion rules) and `lib/markdown.ts` (GFM tables, code fence
  languages, TOC extraction).
- One Playwright smoke test: `/` renders categories, clicking a card opens the
  overlay, `Esc` closes it.

## Deployment

Vercel, static generation. `npm run build` must pass with zero type errors and
zero lint errors before deploy.

## Left to the builder

- Exact spacing scale and type ramp values.
- Whether the overlay uses a route interception or a client dialog; interception
  is preferred but may be dropped if it complicates the first version.
- Final sprite artwork (placeholder SVG acceptable in v1).
