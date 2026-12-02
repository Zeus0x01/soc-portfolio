import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Article } from "@/components/blog/Article";
import {
  getAdjacentPublicPosts,
  getPublicCategory,
  getPublicNote,
  getRelatedPublicPosts,
  listPublicPosts,
} from "@/lib/cms/public";
import { renderNote, stripTitleHeading } from "@/lib/markdown";

type Params = { category: string; slug: string };

export const revalidate = 60;

export async function generateStaticParams(): Promise<Params[]> {
  const posts = await listPublicPosts();
  return posts.map((post) => ({
    category: post.category,
    slug: post.slug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { category, slug } = await params;
  const note = await getPublicNote(category, slug);
  if (!note) return { title: "Not found" };

  const title = note.meta.seoTitle || note.meta.title;
  const description =
    note.meta.seoDescription || note.meta.note || undefined;

  return {
    title,
    description,
    alternates: { canonical: `/blog/${category}/${slug}` },
    openGraph: {
      type: "article",
      title,
      description,
      publishedTime: note.meta.date,
      tags: note.meta.tags,
    },
  };
}

export default async function ArticlePage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { category, slug } = await params;
  const note = await getPublicNote(category, slug);
  if (!note) notFound();

  const [categoryMeta, related, adjacent] = await Promise.all([
    getPublicCategory(note.meta.category),
    getRelatedPublicPosts(note.meta.category, note.meta.slug),
    getAdjacentPublicPosts(note.meta.category, note.meta.slug),
  ]);

  const { html, toc } = renderNote(
    stripTitleHeading(note.body, note.meta.title),
    note.meta.ext,
  );

  return (
    <main className="page page--article" id="main" data-page>
      <Article
        meta={note.meta}
        categoryTitle={categoryMeta?.title ?? note.meta.category}
        html={html}
        toc={toc}
        related={related}
        prev={adjacent.prev}
        next={adjacent.next}
      />
    </main>
  );
}
