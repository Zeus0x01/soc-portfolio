import GithubSlugger from "github-slugger";
import type { Schema } from "hast-util-sanitize";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import rehypeHighlight from "rehype-highlight";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import rehypeSlug from "rehype-slug";
import rehypeStringify from "rehype-stringify";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";

export type TocEntry = { id: string; text: string; depth: number };

type MdNode = {
  type?: string;
  depth?: number;
  value?: string;
  children?: MdNode[];
};

/**
 * Sanitize options. `clobberPrefix` is cleared so heading ids survive and the
 * table of contents can link to them. Highlight classes are allowed through.
 */
const baseAttributes = defaultSchema.attributes ?? {};

const sanitizeOptions: Schema = {
  ...defaultSchema,
  clobberPrefix: "",
  attributes: {
    ...baseAttributes,
    "*": [...(baseAttributes["*"] ?? []), "dir"],
    code: [["className", /^hljs$/, /^language-/, /^hljs-/]],
    span: [["className", /^hljs-/]],
    pre: [["className", /^hljs$/, /^plain$/]],
    h1: [["id"]],
    h2: [["id"]],
    h3: [["id"]],
    h4: [["id"]],
    h5: [["id"]],
    h6: [["id"]],
  },
};

const processor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkRehype)
  .use(rehypeSlug)
  .use(rehypeAutolinkHeadings, { behavior: "wrap" })
  .use(rehypeHighlight, { detect: false })
  .use(rehypeSanitize, sanitizeOptions)
  .use(rehypeStringify);

function textOf(node: MdNode): string {
  if (typeof node.value === "string") return node.value;
  return (node.children ?? []).map(textOf).join("");
}

function collectToc(root: MdNode): TocEntry[] {
  const slugger = new GithubSlugger();
  const toc: TocEntry[] = [];

  const visit = (node: MdNode): void => {
    if (node.type === "heading" && typeof node.depth === "number") {
      const text = textOf(node).trim();
      toc.push({ id: slugger.slug(text), text, depth: node.depth });
    }
    for (const child of node.children ?? []) visit(child);
  };

  visit(root);
  return toc;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Removes the leading H1 when it is the heading the note title was taken from.
 * Article pages render that title themselves, so keeping it would duplicate it.
 */
export function stripTitleHeading(body: string, title: string): string {
  const match = /^\s*#\s+(.+?)\s*(?:\r?\n|$)/.exec(body);
  if (!match) return body;

  const heading = match[1]?.trim() ?? "";
  if (heading !== title.trim()) return body;

  return body.slice(match[0].length);
}

export function renderNote(
  body: string,
  ext: "md" | "txt",
): { html: string; toc: TocEntry[] } {  if (ext === "txt") {
    return {
      html: `<pre class="plain"><code>${escapeHtml(body)}</code></pre>`,
      toc: [],
    };
  }

  const tree = processor.parse(body) as unknown as MdNode;
  const toc = collectToc(tree);
  const html = String(processor.processSync(body));

  return { html, toc };
}
