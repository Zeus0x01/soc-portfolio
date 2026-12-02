import { AdminFlash } from "@/components/admin/AdminFlash";
import { AdminPage } from "@/components/admin/AdminPage";
import { ConfirmForm } from "@/components/admin/ConfirmForm";
import { CopyButton } from "@/components/admin/CopyButton";
import { MediaUploadPanel } from "@/components/admin/MediaUploadPanel";
import {
  deleteMediaAction,
  updateMediaAltAction,
} from "@/app/admin/actions/media";
import { listAdminMedia } from "@/lib/cms/admin";
import { formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default async function MediaPage({
  searchParams,
}: {
  searchParams: Promise<{
    saved?: string;
    deleted?: string;
    error?: string;
  }>;
}) {
  const query = await searchParams;
  const media = await listAdminMedia();

  return (
    <AdminPage
      eyebrow="// assets"
      title="media"
      description="Uploads for covers and project screenshots. The bucket is private; the public URL streams through the app."
    >
      <AdminFlash
        saved={query.saved === "1"}
        deleted={query.deleted === "1"}
        error={query.error}
      />

      <MediaUploadPanel />

      {media.length === 0 ? (
        <p className="admin-empty">No files uploaded yet.</p>
      ) : (
        <div className="admin-media-grid">
          {media.map((item) => (
            <article className="admin-media-card" key={item.id}>
              {item.mime.startsWith("image/") ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.url} alt={item.alt} />
              ) : (
                <p className="admin-empty">PDF file</p>
              )}

              <div className="admin-media-card__meta">
                <strong>{item.mime}</strong>
                {formatBytes(item.bytes)} · {formatDate(item.created_at)}
              </div>

              <form action={updateMediaAltAction} className="admin-form">
                <input type="hidden" name="id" value={item.id} />
                <input
                  className="admin-field__input"
                  name="alt"
                  defaultValue={item.alt}
                  placeholder="alt text"
                  aria-label="Alt text"
                />
                <div className="admin-actions">
                  <button className="admin-btn admin-btn--sm" type="submit">
                    save alt
                  </button>
                  <CopyButton value={item.url} />
                  <a
                    className="admin-btn admin-btn--sm"
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    open ↗
                  </a>
                </div>
              </form>

              <code className="admin-media-card__meta">{item.url}</code>

              <ConfirmForm
                action={deleteMediaAction}
                message="Delete this file? Posts using its URL will show a broken image."
                className="admin-actions"
              >
                <input type="hidden" name="id" value={item.id} />
                <button
                  className="admin-btn admin-btn--danger admin-btn--sm"
                  type="submit"
                >
                  delete file
                </button>
              </ConfirmForm>
            </article>
          ))}
        </div>
      )}
    </AdminPage>
  );
}
