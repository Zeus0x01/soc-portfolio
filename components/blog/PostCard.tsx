import Link from "next/link";
import type { PostMeta } from "@/lib/content";
import { formatDate, isArabic } from "@/lib/format";

export function PostCard({
  post,
  featured = false,
}: {
  post: PostMeta;
  featured?: boolean;
}) {
  const arabic = isArabic(post.title);

  return (
    <Link
      className={featured ? "post post--featured" : "post"}
      href={`/blog/${post.category}/${post.slug}`}
      data-accent={post.categoryAccent}
    >
      <span className="post__bar">
        <span className="post__cat">{post.categoryTitle}</span>
        <span className="post__date">{formatDate(post.date)}</span>
      </span>

      <span className="post__body">
        <span
          className={arabic ? "post__title is-ar" : "post__title"}
          dir="auto"
          lang={arabic ? "ar" : undefined}
        >
          {post.title}
        </span>

        {post.note ? (
          <span className="post__excerpt" dir="auto">
            {post.note}
          </span>
        ) : null}

        <span className="post__foot">
          <span className="post__tags">
            {post.tags.slice(0, 3).map((tag) => (
              <span className="chip" key={tag}>
                {tag}
              </span>
            ))}
          </span>
          <span className="post__time">{post.readingMinutes} min</span>
        </span>
      </span>
    </Link>
  );
}
