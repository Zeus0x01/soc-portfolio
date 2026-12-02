import Link from "next/link";
import type { NoteMeta, PostMeta } from "@/lib/content";
import { formatDate, isArabic, readingLabel } from "@/lib/format";
import type { TocEntry } from "@/lib/markdown";
import { slugify } from "@/lib/slug";
import { Toc } from "../Toc";
import { PostCard } from "./PostCard";

type Props = {
  meta: NoteMeta;
  categoryTitle: string;
  html: string;
  toc: TocEntry[];
  related: PostMeta[];
  prev?: PostMeta;
  next?: PostMeta;
};

function postHref(post: PostMeta): string {
  return `/blog/${post.category}/${post.slug}`;
}

export function Article({
  meta,
  categoryTitle,
  html,
  toc,
  related,
  prev,
  next,
}: Props) {
  return (
    <div className="article-wrap">
      <article className="article" dir={meta.dir}>
        <nav className="crumb" aria-label="Breadcrumb">
          <Link href="/blog">blog</Link>
          <span aria-hidden="true">/</span>
          <Link href={`/category/${meta.category}`}>{categoryTitle}</Link>
        </nav>

        <h1
          className={isArabic(meta.title) ? "article__title is-ar" : "article__title"}
          dir="auto"
          lang={isArabic(meta.title) ? "ar" : undefined}
        >
          {meta.title}
        </h1>

        <p className="article__meta">
          <time dateTime={meta.date}>{formatDate(meta.date)}</time>
          <span aria-hidden="true">·</span>
          <span>{readingLabel(meta.readingMinutes)}</span>
          <span aria-hidden="true">·</span>
          <span>{meta.ext === "txt" ? "plain text" : "markdown"}</span>
        </p>

        {meta.tags.length > 0 ? (
          <ul className="article__tags">
            {meta.tags.map((tag) => (
              <li key={tag}>
                <Link className="chip" href={`/tag/${slugify(tag)}`}>
                  {tag}
                </Link>
              </li>
            ))}
          </ul>
        ) : null}

        {toc.length > 1 ? (
          <details className="toc-mobile">
            <summary>on this page</summary>
            <Toc entries={toc} />
          </details>
        ) : null}

        <div
          className="prose"
          dir="auto"
          dangerouslySetInnerHTML={{ __html: html }}
        />

        {related.length > 0 ? (
          <section className="related">
            <h2 className="related__title">related</h2>
            <div className="post-grid post-grid--related">
              {related.map((post) => (
                <PostCard key={`${post.category}/${post.slug}`} post={post} />
              ))}
            </div>
          </section>
        ) : null}

        <nav className="pager" aria-label="Article navigation">
          {prev ? (
            <Link className="pager__item" href={postHref(prev)}>
              <span className="pager__dir">← newer</span>
              <span className="pager__title" dir="auto">
                {prev.title}
              </span>
            </Link>
          ) : (
            <span />
          )}

          {next ? (
            <Link className="pager__item pager__item--next" href={postHref(next)}>
              <span className="pager__dir">older →</span>
              <span className="pager__title" dir="auto">
                {next.title}
              </span>
            </Link>
          ) : null}
        </nav>

        <p className="article__back">
          <Link className="text-link" href="/blog">
            ← all articles
          </Link>
        </p>
      </article>

      <aside className="article-side">
        <Toc entries={toc} />
      </aside>
    </div>
  );
}
