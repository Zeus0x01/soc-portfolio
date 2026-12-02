import Link from "next/link";
import type { PostMeta } from "@/lib/content";
import { PostCard } from "./blog/PostCard";
import { SectionHead } from "./SectionHead";

export function LatestNotes({ posts }: { posts: PostMeta[] }) {
  return (
    <section className="sec" id="notes" data-section>
      <SectionHead
        index="07"
        title="latest notes"
        note="Working notes on Windows investigations, detection and DFIR. Written in markdown, published as articles."
      />

      {posts.length === 0 ? (
        <p className="empty">No articles yet.</p>
      ) : (
        <div className="post-grid">
          {posts.map((post) => (
            <PostCard key={`${post.category}/${post.slug}`} post={post} />
          ))}
        </div>
      )}

      <p className="sec__more">
        <Link className="btn" href="/blog">
          all articles →
        </Link>
      </p>
    </section>
  );
}
