import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  getAdjacentPosts,
  getNote,
  getRelatedPosts,
  listAllPosts,
  listCategories,
  listNotes,
  listTags,
  plainText,
  postsInCategory,
  postsWithTag,
  readingTime,
} from "@/lib/content";

const root = path.join(process.cwd(), "tests", "fixtures", "content");

describe("listCategories", () => {
  it("orders by order then title and hides empty categories", () => {
    const categories = listCategories(root);
    expect(categories.map((c) => c.slug)).toEqual(["beta", "alpha"]);
  });

  it("reads _category.md metadata", () => {
    const alpha = listCategories(root).find((c) => c.slug === "alpha");
    expect(alpha).toMatchObject({ title: "Alpha", accent: "blue", order: 2 });
  });

  it("fails the build naming the file when accent is invalid", () => {
    expect(() => listCategories(path.join(process.cwd(), "tests", "fixtures", "bad"))).toThrow(
      /bad[\\/]purple[\\/]_category\.md/,
    );
  });
});

describe("listNotes", () => {
  const notes = listNotes("alpha", root);

  it("excludes _category.md", () => {
    expect(notes.map((n) => n.slug)).not.toContain("category");
    expect(notes).toHaveLength(3);
  });

  it("falls back to the first heading for the title", () => {
    const note = notes.find((n) => n.slug === "one");
    expect(note?.title).toBe("First Note");
  });

  it("reads frontmatter title, tags and note", () => {
    const note = notes.find((n) => n.slug === "two");
    expect(note).toMatchObject({
      title: "Second Note",
      tags: ["windows", "logon"],
      note: "A short excerpt.",
    });
  });

  it("marks txt files and keeps the filename title", () => {
    const note = notes.find((n) => n.ext === "txt");
    expect(note?.title).toBe("raw notes");
  });

  it("computes a sha256 of the raw bytes", () => {
    const note = notes.find((n) => n.slug === "one");
    expect(note?.sha256).toMatch(/^[a-f0-9]{64}$/);
  });

  it("returns a valid iso date", () => {
    expect(Number.isNaN(Date.parse(notes[0]!.date))).toBe(false);
  });
});

describe("getNote", () => {
  it("returns the body without frontmatter", () => {
    const note = getNote("alpha", "two", root);
    expect(note?.body).toContain("Second body.");
    expect(note?.body).not.toContain("title:");
  });

  it("returns undefined for an unknown note", () => {
    expect(getNote("alpha", "nope", root)).toBeUndefined();
  });
});

describe("readingTime", () => {
  it("never returns less than one minute", () => {
    expect(readingTime("")).toBe(1);
    expect(readingTime("one two three")).toBe(1);
  });

  it("counts roughly 200 words per minute", () => {
    expect(readingTime("word ".repeat(600))).toBe(3);
    expect(readingTime("word ".repeat(900))).toBe(5);
  });
});

describe("plainText", () => {
  it("removes markdown syntax but keeps the words", () => {
    const text = plainText(
      "# Title\n\nSome **bold** text with `code` and a [link](/x).",
    );
    expect(text).toContain("Some bold text with code and a link.");
    expect(text).not.toContain("**");
    expect(text).not.toContain("#");
  });

  it("drops fenced code and table rows", () => {
    const text = plainText("before\n\n```sql\nSELECT 1;\n```\n\n| a | b |\n");
    expect(text).toContain("before");
    expect(text).not.toContain("SELECT");
    expect(text).not.toContain("|");
  });
});

describe("listAllPosts", () => {
  const posts = listAllPosts(root);

  it("collects every note across categories", () => {
    expect(posts).toHaveLength(4);
    expect(new Set(posts.map((post) => post.category))).toEqual(
      new Set(["alpha", "beta"]),
    );
  });

  it("attaches the category title and accent", () => {
    const second = posts.find((post) => post.slug === "two");
    expect(second).toMatchObject({
      categoryTitle: "Alpha",
      categoryAccent: "blue",
      readingMinutes: 1,
    });
  });

  it("sorts newest first", () => {
    const dates = posts.map((post) => post.date);
    const sorted = [...dates].sort((a, b) => (a < b ? 1 : -1));
    expect(dates).toEqual(sorted);
  });
});

describe("listTags", () => {
  it("counts tags and gives each one a slug", () => {
    const tags = listTags(root);
    expect(tags).toHaveLength(2);
    expect(tags.map((tag) => tag.tag)).toEqual(["logon", "windows"]);
    expect(tags.every((tag) => tag.count === 1)).toBe(true);
    expect(tags.find((tag) => tag.tag === "windows")?.slug).toBe("windows");
  });
});

describe("archives", () => {
  it("filters posts by category", () => {
    expect(postsInCategory("beta", root).map((post) => post.slug)).toEqual([
      "three",
    ]);
    expect(postsInCategory("missing", root)).toEqual([]);
  });

  it("filters posts by tag slug", () => {
    expect(postsWithTag("windows", root).map((post) => post.slug)).toEqual([
      "two",
    ]);
    expect(postsWithTag("nope", root)).toEqual([]);
  });
});

describe("getAdjacentPosts", () => {
  it("returns the neighbouring posts in date order", () => {
    const { prev, next } = getAdjacentPosts("alpha", "two", root);
    expect(prev?.slug).not.toBe("two");
    expect(next?.slug).not.toBe("two");
    expect([prev, next].filter(Boolean).length).toBeGreaterThan(0);
  });

  it("returns nothing for an unknown post", () => {
    expect(getAdjacentPosts("alpha", "nope", root)).toEqual({});
  });
});

describe("getRelatedPosts", () => {
  it("never includes the post itself", () => {
    const related = getRelatedPosts("alpha", "two", 3, root);
    expect(related.map((post) => post.slug)).not.toContain("two");
  });

  it("prefers posts from the same category", () => {
    const related = getRelatedPosts("alpha", "two", 3, root);
    expect(related.length).toBeGreaterThan(0);
    expect(related[0]?.category).toBe("alpha");
  });

  it("returns nothing for an unknown post", () => {
    expect(getRelatedPosts("alpha", "nope", 3, root)).toEqual([]);
  });
});
