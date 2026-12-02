"use client";

import { useRouter } from "next/navigation";
import { MediaUpload } from "./MediaUpload";

export function MediaUploadPanel() {
  const router = useRouter();

  return (
    <div className="admin-card">
      <h2 className="admin-card__title">upload</h2>
      <p className="admin-muted" style={{ marginBottom: "0.6rem" }}>
        PNG, JPEG, WebP, GIF or PDF up to 10 MB. Files land in the private
        uploads bucket and are served through /api/media/&lt;id&gt;.
      </p>
      <MediaUpload
        label="upload file"
        onUploaded={() => router.refresh()}
      />
    </div>
  );
}
