/**
 * Turns a file or directory name into a URL slug.
 * Unicode letters are preserved so Arabic filenames keep working.
 */
export function slugify(name: string): string {
  return name
    .normalize("NFKC")
    .trim()
    .toLowerCase()
    .replace(/['"’‘]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Throws when two entries resolve to the same slug, naming both files.
 */
export function assertUniqueSlugs(
  entries: readonly { slug: string; path: string }[],
): void {
  const seen = new Map<string, string>();

  for (const entry of entries) {
    const previous = seen.get(entry.slug);
    if (previous !== undefined) {
      throw new Error(
        `Slug collision "${entry.slug}": ${previous} and ${entry.path}`,
      );
    }
    seen.set(entry.slug, entry.path);
  }
}
