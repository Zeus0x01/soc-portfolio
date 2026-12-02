import { describe, expect, it } from "vitest";
import { renderNote, stripTitleHeading } from "@/lib/markdown";

describe("renderNote", () => {
  it("renders GFM tables", () => {
    const { html } = renderNote("| a | b |\n| - | - |\n| 1 | 2 |", "md");
    expect(html).toContain("<table>");
  });

  it("highlights fenced code with its language", () => {
    const { html } = renderNote("```sql\nSELECT 1;\n```", "md");
    expect(html).toContain("language-sql");
    expect(html).toContain("hljs");
  });

  it("gives headings ids and builds a matching table of contents", () => {
    const { html, toc } = renderNote("# One\n\n## Two Words\n", "md");
    expect(toc).toEqual([
      { id: "one", text: "One", depth: 1 },
      { id: "two-words", text: "Two Words", depth: 2 },
    ]);
    expect(html).toContain('id="two-words"');
  });

  it("strips script tags", () => {
    const { html } = renderNote("hello\n\n<script>alert(1)</script>", "md");
    expect(html).not.toContain("<script");
  });

  it("renders txt as escaped literal text with no toc", () => {
    const { html, toc } = renderNote("<b>hi</b>\n# not a heading", "txt");
    expect(toc).toEqual([]);
    expect(html).toContain("&lt;b&gt;hi&lt;/b&gt;");
    expect(html).not.toContain("<b>");
  });

  it("keeps arabic text and inline code isolated", () => {
    const { html } = renderNote("تحليل الحوادث مع `4624` ثم النهاية", "md");
    expect(html).toContain("تحليل الحوادث");
    expect(html).toContain("<code>4624</code>");
  });
});

describe("stripTitleHeading", () => {
  it("removes a leading heading that matches the title", () => {
    expect(stripTitleHeading("# First Note\n\nBody.", "First Note")).toBe(
      "Body.",
    );
  });

  it("leaves the body alone when the heading differs", () => {
    const body = "# Something Else\n\nBody.";
    expect(stripTitleHeading(body, "First Note")).toBe(body);
  });

  it("ignores a heading that is not first", () => {
    const body = "Intro.\n\n# First Note\n\nBody.";
    expect(stripTitleHeading(body, "First Note")).toBe(body);
  });
});
