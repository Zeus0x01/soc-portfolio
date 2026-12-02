# SOC Portfolio Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a statically generated Next.js site where dropping a markdown file into `content/<category>/` produces a portfolio card and a rendered note.

**Architecture:** Next.js App Router, all pages statically generated. `lib/` holds pure functions that read the filesystem and render markdown on the server. Presentational components in `components/`. One intercepting route renders notes as an overlay while deep links hit the full page.

**Tech Stack:** Next.js 15, React 19, TypeScript strict, plain CSS with custom properties, `gray-matter`, `unified` (`remark-parse`, `remark-gfm`, `remark-rehype`, `rehype-slug`, `rehype-autolink-headings`, `rehype-highlight`, `rehype-sanitize`, `rehype-stringify`), `github-slugger`, Vitest.

**Spec:** `docs/superpowers/specs/2026-11-30-soc-portfolio-design.md`

## Global Constraints

- TypeScript `strict: true`, no `any`.
- Site chrome is English and LTR. Notes may be Arabic, English or mixed.
- No client-side markdown fetching; all rendering happens at build time.
- No `dangerouslySetInnerHTML` except on HTML produced by `renderNote`, which always runs `rehype-sanitize`.
- Every build failure caused by content must name the offending file path.
- `npm run build`, `npm run lint` and `npm test` must pass before deploy.

## Review Focus

- A `.txt` file containing markdown syntax must render as literal text, not HTML.
- An Arabic filename must produce a working URL and a readable title.
- Two files that slugify to the same value must fail the build, not silently drop one.
- A note with no frontmatter and no `#` heading must still get a title.
- A note body containing `<script>` must not execute.

---

### Task 1: Scaffold

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `vitest.config.ts`, `.gitignore`
- Create: `app/layout.tsx`, `app/globals.css`

**Interfaces:**
- Produces: a running Next app at `/` and a `npm test` that exits 0 with no tests yet.

- [ ] **Step 1:** Create `package.json` with scripts `dev`, `build`, `start`, `lint`, `test` (`vitest run`). Dependencies: `next`, `react`, `react-dom`, `gray-matter`, `unified`, `remark-parse`, `remark-gfm`, `remark-rehype`, `rehype-slug`, `rehype-autolink-headings`, `rehype-highlight`, `rehype-sanitize`, `rehype-stringify`, `github-slugger`. Dev: `typescript`, `@types/node`, `@types/react`, `@types/react-dom`, `vitest`.
- [ ] **Step 2:** Add `tsconfig.json` with `"strict": true`, `"paths": { "@/*": ["./*"] }`, and Next's plugin entry.
- [ ] **Step 3:** Add `app/globals.css` containing the design tokens from the spec as `:root` custom properties, plus base typography and focus styles.
- [ ] **Step 4:** Add `app/layout.tsx` loading the six fonts via `next/font/google`, setting `<html lang="en" dir="ltr">`, and applying the font variables to `<body>`.
- [ ] **Step 5:** Run `npm run build`; expect success.

### Task 2: Slugs

**Files:**
- Create: `lib/slug.ts`, `tests/slug.test.ts`

**Interfaces:**
- Produces: `slugify(name: string): string`, `assertUniqueSlugs(entries: { slug: string; path: string }[]): void`.

- [ ] **Step 1:** Write failing tests: `slugify('Event Logs 4624') === 'event-logs-4624'`; `slugify('تحليل الحوادث') === 'تحليل-الحوادث'`; `slugify('a__b  c') === 'a-b-c'`; `assertUniqueSlugs` throws naming both paths when two entries share a slug.
- [ ] **Step 2:** Run `npm test`; expect failure (module missing).
- [ ] **Step 3:** Implement `slugify` (lowercase, trim, collapse non-alphanumerics to `-`, keep Unicode letters, strip leading/trailing `-`) and `assertUniqueSlugs`.
- [ ] **Step 4:** Run `npm test`; expect pass.
- [ ] **Step 5:** Commit.

### Task 3: Content discovery

**Files:**
- Create: `lib/content.ts`, `tests/content.test.ts`
- Create: `content/windows-investigation/_category.md` and two `.md` fixtures under `tests/fixtures/content/`

**Interfaces:**
- Produces:
  - `type Accent = 'red' | 'teal' | 'ochre' | 'moss' | 'ink'`
  - `type Category = { slug: string; title: string; description: string; accent: Accent; order: number }`
  - `type NoteMeta = { category: string; slug: string; title: string; date: string; tags: string[]; note: string; stamp?: string; order: number; sha256: string; ext: 'md' | 'txt'; dir: 'rtl' | 'ltr' | 'auto' }`
  - `listCategories(): Category[]`
  - `listNotes(categorySlug: string): NoteMeta[]`
  - `getNote(categorySlug: string, slug: string): { meta: NoteMeta; body: string }`

- [ ] **Step 1:** Write failing tests against `tests/fixtures/content`: category order follows `order` then title; `_category.md` is excluded from notes; empty categories are hidden; title falls back to first `#` heading, then filename; `date` falls back to mtime ISO string; `sha256` is the hex digest of the raw bytes; `.txt` sets `ext: 'txt'`; unknown `accent` throws naming the file.
- [ ] **Step 2:** Run `npm test`; expect failure.
- [ ] **Step 3:** Implement with `node:fs` and `gray-matter`, taking the content root from `process.env.CONTENT_DIR ?? path.join(process.cwd(), 'content')`.
- [ ] **Step 4:** Run `npm test`; expect pass.
- [ ] **Step 5:** Commit.

### Task 4: Markdown rendering

**Files:**
- Create: `lib/markdown.ts`, `tests/markdown.test.ts`

**Interfaces:**
- Consumes: `NoteMeta['ext']`.
- Produces: `type TocEntry = { id: string; text: string; depth: number }`; `renderNote(body: string, ext: 'md' | 'txt'): { html: string; toc: TocEntry[] }`.

- [ ] **Step 1:** Write failing tests: GFM table becomes `<table>`; a fenced `sql` block gets `class="hljs language-sql"`; headings get ids and a matching `toc` array; `<script>alert(1)</script>` is stripped; `ext === 'txt'` returns `<pre>` with escaped text and an empty `toc`.
- [ ] **Step 2:** Run `npm test`; expect failure.
- [ ] **Step 3:** Implement the unified pipeline with `rehype-sanitize` configured to keep `className` on `code`/`pre`/`span` and heading `id`s; collect headings with `github-slugger` during the run.
- [ ] **Step 4:** Run `npm test`; expect pass.
- [ ] **Step 5:** Commit.

### Task 5: Presentational components

**Files:**
- Create: `components/Hero.tsx`, `components/CategorySection.tsx`, `components/FileCard.tsx`, `components/Toc.tsx`, `components/NoteView.tsx`, `components/Stamp.tsx`

**Interfaces:**
- Consumes: `Category`, `NoteMeta`, `TocEntry`.
- Produces: `<NoteView meta={NoteMeta} html={string} toc={TocEntry[]} />`, `<FileCard meta={NoteMeta} href={string} />`, `<CategorySection category={Category} notes={NoteMeta[]} />`.

- [ ] **Step 1:** Build the components as server components with no client state except where a hook is required.
- [ ] **Step 2:** `FileCard` renders a link to `/files/${category}/${slug}`; the overlay interception handles the modal case without extra JS.
- [ ] **Step 3:** Run `npm run build`; expect success with a temporary page.

### Task 6: Routes

**Files:**
- Create: `app/page.tsx`, `app/files/[category]/[slug]/page.tsx`, `app/@modal/(.)files/[category]/[slug]/page.tsx`, `app/@modal/default.tsx`
- Modify: `app/layout.tsx` to accept the `modal` slot.

**Interfaces:**
- Consumes: `listCategories`, `listNotes`, `getNote`, `renderNote`.

- [ ] **Step 1:** `app/page.tsx` renders `Hero` then one `CategorySection` per category.
- [ ] **Step 2:** Add `generateStaticParams` for every note in both routes.
- [ ] **Step 3:** `app/@modal/(.)files/[category]/[slug]/page.tsx` renders `NoteView` inside a dialog shell; `default.tsx` returns `null`.
- [ ] **Step 4:** Run `npm run build`; expect every route prerendered.

### Task 7: Evidence Locker styling

**Files:**
- Modify: `app/globals.css`

- [ ] **Step 1:** Style folder cards, torn-paper dividers, stamps, hash micro-labels, paper grain, and the overlay.
- [ ] **Step 2:** Add `dir="auto"` on note body blocks and `unicode-bidi: isolate` on `code`, `a`, `strong`.
- [ ] **Step 3:** Add the single scroll-reveal `IntersectionObserver` in a small client component, disabled under `prefers-reduced-motion`.
- [ ] **Step 4:** Run `npm run build`; expect success.

### Task 8: Content and smoke test

**Files:**
- Create: `content/windows-investigation/*.md` (copies of the author's notes)
- Create: `tests/e2e/smoke.spec.ts`

- [ ] **Step 1:** Copy the author's two notes into `content/windows-investigation/` without editing them.
- [ ] **Step 2:** Write a Playwright smoke test: `/` lists at least one category; clicking a card shows the note; `Esc` closes it.
- [ ] **Step 3:** Run `npm run build && npm test`; expect pass.
