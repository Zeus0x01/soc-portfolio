import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { assertUniqueSlugs, slugify } from "./slug";
import { readingTime } from "./text";

export { plainText, readingTime } from "./text";

export const ACCENTS = ["orange", "blue", "green", "red", "slate"] as const;
export type Accent = (typeof ACCENTS)[number];

export type Dir = "rtl" | "ltr" | "auto";

export type Category = {
  slug: string;
  title: string;
  description: string;
  accent: Accent;
  order: number;
};

export type NoteMeta = {
  category: string;
  slug: string;
  title: string;
  date: string;
  tags: string[];
  note: string;
  stamp?: string;
  order: number;
  sha256: string;
  ext: "md" | "txt";
  dir: Dir;
  readingMinutes: number;
};

export type Note = { meta: NoteMeta; body: string };

export type PostMeta = NoteMeta & {
  categoryTitle: string;
  categoryAccent: Accent;
  seoTitle?: string;
  seoDescription?: string;
};

export type TagCount = { tag: string; slug: string; count: number };

const NOTE_EXTENSIONS = new Set([".md", ".txt"]);
const CATEGORY_META = "_category.md";

export function contentRoot(): string {
  return process.env.CONTENT_DIR ?? path.join(process.cwd(), "content");
}

function isAccent(value: unknown): value is Accent {
  return typeof value === "string" && (ACCENTS as readonly string[]).includes(value);
}

function isDir(value: unknown): value is Dir {
  return value === "rtl" || value === "ltr" || value === "auto";
}

function toIsoDate(value: unknown, fallbackMs: number): string {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) return parsed.toISOString();
  }
  return new Date(fallbackMs).toISOString();
}

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((entry): entry is string => typeof entry === "string");
}

function firstHeading(body: string): string | undefined {
  const match = /^#{1,6}\s+(.+?)\s*$/m.exec(body);
  return match?.[1]?.trim();
}

function humanize(name: string): string {
  return name.replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim();
}

/**
 * Fallback excerpt for notes without a `note:` field: the longest real
 * paragraph near the top, with markdown syntax removed and trimmed to roughly
 * two lines.
 */
function deriveExcerpt(body: string): string {
  const withoutCode = body.replace(/```[\s\S]*?```/g, "");
  const blocks = withoutCode.split(/\r?\n\s*\r?\n/);
  let best = "";

  for (const block of blocks.slice(0, 8)) {
    const lines = block.split(/\r?\n/).filter((line) => line.trim() !== "");
    const listLines = lines.filter((line) =>
      /^\s*(?:[-*+]|\d+\.)\s+/.test(line),
    ).length;

    // A flattened list reads badly on a card; prefer a real paragraph.
    if (listLines > 0 && listLines >= lines.length / 2) continue;

    const text = block
      .replace(/^\s*#{1,6}\s+.*$/gm, "")
      .replace(/^\s*\|.*$/gm, "")
      .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/[`*_~>#|]/g, "")
      .replace(/\s+/g, " ")
      .trim();

    if (text.length >= 40 && text.length > best.length) best = text;
  }

  if (best === "") return "";
  return best.length > 190 ? `${best.slice(0, 187).trimEnd()}…` : best;
}

function readCategoryMeta(root: string, directory: string): Category {
  const metaPath = path.join(root, directory, CATEGORY_META);
  let title = humanize(directory);
  let description = "";
  let accent: Accent = "slate";
  let order = 0;

  if (fs.existsSync(metaPath)) {
    const { data } = matter(fs.readFileSync(metaPath, "utf8"));
    if (typeof data.title === "string" && data.title.trim() !== "") title = data.title;
    if (typeof data.description === "string") description = data.description;
    if (data.accent !== undefined) {
      if (!isAccent(data.accent)) {
        throw new Error(
          `Invalid accent "${String(data.accent)}" in ${metaPath}. Allowed: ${ACCENTS.join(", ")}`,
        );
      }
      accent = data.accent;
    }
    if (typeof data.order === "number") order = data.order;
  }

  return { slug: slugify(directory), title, description, accent, order };
}

function noteFileNames(root: string, directory: string): string[] {
  const absolute = path.join(root, directory);
  return fs
    .readdirSync(absolute, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .filter((name) => !name.startsWith("."))
    .filter((name) => name !== CATEGORY_META)
    .filter((name) => NOTE_EXTENSIONS.has(path.extname(name).toLowerCase()));
}

function readNote(root: string, directory: string, fileName: string): Note {
  const absolute = path.join(root, directory, fileName);
  const bytes = fs.readFileSync(absolute);
  const stat = fs.statSync(absolute);
  const ext = path.extname(fileName).toLowerCase() === ".txt" ? "txt" : "md";
  const raw = bytes.toString("utf8");
  const baseName = path.basename(fileName, path.extname(fileName));

  const parsed = ext === "md" ? matter(raw) : { data: {} as Record<string, unknown>, content: raw };
  const data = parsed.data;
  const body = parsed.content;

  const title =
    (typeof data.title === "string" && data.title.trim() !== "" && data.title) ||
    (ext === "md" ? firstHeading(body) : undefined) ||
    humanize(baseName);

  const note =
    typeof data.note === "string" && data.note.trim() !== ""
      ? data.note
      : deriveExcerpt(body);

  const meta: NoteMeta = {
    category: slugify(directory),
    slug: slugify(baseName),
    title,
    date: toIsoDate(data.date, stat.mtimeMs),
    tags: toStringArray(data.tags),
    note,
    stamp: typeof data.stamp === "string" && data.stamp.trim() !== "" ? data.stamp : undefined,
    order: typeof data.order === "number" ? data.order : Number.POSITIVE_INFINITY,
    sha256: crypto.createHash("sha256").update(bytes).digest("hex"),
    ext,
    dir: isDir(data.dir) ? data.dir : "auto",
    readingMinutes: readingTime(body),
  };

  return { meta, body };
}

function categoryDirectories(root: string): string[] {
  if (!fs.existsSync(root)) return [];
  return fs
    .readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .filter((name) => !name.startsWith("."));
}

export function listNotes(categorySlug: string, root = contentRoot()): NoteMeta[] {
  const directory = categoryDirectories(root).find(
    (name) => slugify(name) === categorySlug,
  );
  if (directory === undefined) return [];

  const entries = noteFileNames(root, directory).map((fileName) => {
    const note = readNote(root, directory, fileName);
    return {
      slug: note.meta.slug,
      path: path.join(root, directory, fileName),
      meta: note.meta,
    };
  });

  assertUniqueSlugs(entries);

  return entries
    .map((entry) => entry.meta)
    .sort((a, b) => {
      if (a.order !== b.order) return a.order - b.order;
      if (a.date !== b.date) return a.date < b.date ? 1 : -1;
      return a.title.localeCompare(b.title);
    });
}

export function listCategories(root = contentRoot()): Category[] {
  return categoryDirectories(root)
    .map((directory) => readCategoryMeta(root, directory))
    .filter((category) => listNotes(category.slug, root).length > 0)
    .sort((a, b) => {
      if (a.order !== b.order) return a.order - b.order;
      return a.title.localeCompare(b.title);
    });
}

export function getNote(
  categorySlug: string,
  noteSlug: string,
  root = contentRoot(),
): Note | undefined {
  const directory = categoryDirectories(root).find(
    (name) => slugify(name) === categorySlug,
  );
  if (directory === undefined) return undefined;

  const fileName = noteFileNames(root, directory).find(
    (name) => slugify(path.basename(name, path.extname(name))) === noteSlug,
  );
  if (fileName === undefined) return undefined;

  return readNote(root, directory, fileName);
}

export function getCategory(
  categorySlug: string,
  root = contentRoot(),
): Category | undefined {
  return listCategories(root).find((category) => category.slug === categorySlug);
}

/** Every note across every category, newest first. */
export function listAllPosts(root = contentRoot()): PostMeta[] {
  const posts: PostMeta[] = [];

  for (const category of listCategories(root)) {
    for (const note of listNotes(category.slug, root)) {
      posts.push({
        ...note,
        categoryTitle: category.title,
        categoryAccent: category.accent,
      });
    }
  }

  return posts.sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    return a.title.localeCompare(b.title);
  });
}

export function listTags(root = contentRoot()): TagCount[] {
  const counts = new Map<string, number>();

  for (const post of listAllPosts(root)) {
    for (const tag of post.tags) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }

  return [...counts.entries()]
    .map(([tag, count]) => ({ tag, slug: slugify(tag), count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}

export function postsInCategory(
  categorySlug: string,
  root = contentRoot(),
): PostMeta[] {
  return listAllPosts(root).filter((post) => post.category === categorySlug);
}

export function postsWithTag(tagSlug: string, root = contentRoot()): PostMeta[] {
  return listAllPosts(root).filter((post) =>
    post.tags.some((tag) => slugify(tag) === tagSlug),
  );
}

export function getAdjacentPosts(
  categorySlug: string,
  noteSlug: string,
  root = contentRoot(),
): { prev?: PostMeta; next?: PostMeta } {
  const posts = listAllPosts(root);
  const index = posts.findIndex(
    (post) => post.category === categorySlug && post.slug === noteSlug,
  );
  if (index === -1) return {};

  return { prev: posts[index - 1], next: posts[index + 1] };
}

/**
 * Related posts: same category first, then shared tags. Anything with no
 * signal is left out rather than padded with unrelated articles.
 */
export function getRelatedPosts(
  categorySlug: string,
  noteSlug: string,
  limit = 3,
  root = contentRoot(),
): PostMeta[] {
  const posts = listAllPosts(root);
  const self = posts.find(
    (post) => post.category === categorySlug && post.slug === noteSlug,
  );
  if (!self) return [];

  const tags = new Set(self.tags);

  return posts
    .filter((post) => post !== self)
    .map((post) => ({
      post,
      score:
        (post.category === self.category ? 2 : 0) +
        post.tags.filter((tag) => tags.has(tag)).length,
    }))
    .filter((entry) => entry.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        (a.post.date < b.post.date ? 1 : a.post.date > b.post.date ? -1 : 0),
    )
    .slice(0, limit)
    .map((entry) => entry.post);
}
