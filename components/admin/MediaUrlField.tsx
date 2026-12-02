"use client";

import { useState } from "react";
import { Field } from "./Field";
import { MediaUpload } from "./MediaUpload";

export function MediaUrlField({
  label,
  name,
  defaultValue,
  hint,
}: {
  label: string;
  name: string;
  defaultValue?: string | null;
  hint?: string;
}) {
  const [value, setValue] = useState(defaultValue ?? "");

  return (
    <Field label={label} name={name} hint={hint}>
      <div className="admin-cover">
        <input
          className="admin-field__input"
          id={name}
          name={name}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="/api/media/..."
        />
        <MediaUpload
          label="upload"
          onUploaded={(media) => setValue(media.url)}
        />
      </div>
      {value ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={value} alt="" />
      ) : null}
    </Field>
  );
}
