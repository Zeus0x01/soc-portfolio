import type { PostStatus } from "@/lib/cms/types";

export function StatusBadge({ status }: { status: PostStatus }) {
  return (
    <span className={`admin-badge admin-badge--${status}`}>{status}</span>
  );
}
