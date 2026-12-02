import { describe, expect, it } from "vitest";
import { assertUniqueSlugs, slugify } from "@/lib/slug";

describe("slugify", () => {
  it("lowercases and hyphenates latin names", () => {
    expect(slugify("Event Logs 4624")).toBe("event-logs-4624");
  });

  it("keeps arabic letters", () => {
    expect(slugify("تحليل الحوادث")).toBe("تحليل-الحوادث");
  });

  it("collapses repeated separators", () => {
    expect(slugify("a__b  c")).toBe("a-b-c");
  });

  it("strips quotes and trailing separators", () => {
    expect(slugify("Don't Panic!")).toBe("dont-panic");
  });
});

describe("assertUniqueSlugs", () => {
  it("passes when every slug is unique", () => {
    expect(() =>
      assertUniqueSlugs([
        { slug: "a", path: "content/x/a.md" },
        { slug: "b", path: "content/x/b.md" },
      ]),
    ).not.toThrow();
  });

  it("names both files when slugs collide", () => {
    expect(() =>
      assertUniqueSlugs([
        { slug: "same", path: "content/x/one.md" },
        { slug: "same", path: "content/x/two.md" },
      ]),
    ).toThrow(/content\/x\/one\.md and content\/x\/two\.md/);
  });
});
