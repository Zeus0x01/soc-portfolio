import type { PostMeta } from "@/lib/content";
import { PostCard } from "./PostCard";

export function PostList({
  posts,
  empty = "No articles here yet.",
}: {
  posts: PostMeta[];
  empty?: string;
}) {
  if (posts.length === 0) {
    return <p className="empty">{empty}</p>;
  }

  return (
    <div className="post-grid">
      {posts.map((post) => (
        <PostCard key={`${post.category}/${post.slug}`} post={post} />
      ))}
    </div>
  );
}
