"use client";

import { useRef, useState } from "react";

type UploadedMedia = {
  id: string;
  url: string;
  mime: string;
  bytes: number;
  alt: string;
};

export function MediaUpload({
  onUploaded,
  label = "upload",
}: {
  onUploaded?: (media: UploadedMedia) => void;
  label?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState("");
  const [pending, setPending] = useState(false);

  async function upload() {
    const file = inputRef.current?.files?.[0];
    if (!file) {
      setStatus("Choose a file first.");
      return;
    }

    setPending(true);
    setStatus("");

    const body = new FormData();
    body.set("file", file);

    try {
      const response = await fetch("/api/admin/media/upload", {
        method: "POST",
        body,
      });
      const result = (await response.json().catch(() => null)) as
        | (UploadedMedia & { error?: string })
        | null;

      if (!response.ok) {
        setStatus(result?.error ?? "Upload failed.");
        return;
      }

      if (!result?.id || !result.url) {
        setStatus("Upload failed.");
        return;
      }

      setStatus("Uploaded.");
      if (inputRef.current) inputRef.current.value = "";
      onUploaded?.(result);
    } catch {
      setStatus("Upload failed.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="admin-upload">
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif,application/pdf"
        aria-label="Choose a file to upload"
      />
      <button
        type="button"
        className="admin-btn admin-btn--sm"
        onClick={upload}
        disabled={pending}
      >
        {pending ? "uploading…" : label}
      </button>
      {status ? <span className="admin-upload__status">{status}</span> : null}
    </div>
  );
}
