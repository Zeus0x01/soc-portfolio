"use client";

import { useFormStatus } from "react-dom";

export function SubmitButton({
  children,
  variant = "primary",
  pendingLabel = "saving…",
}: {
  children: React.ReactNode;
  variant?: "primary" | "ghost" | "danger";
  pendingLabel?: string;
}) {
  const { pending } = useFormStatus();

  return (
    <button
      className={`admin-btn admin-btn--${variant}`}
      type="submit"
      disabled={pending}
    >
      {pending ? pendingLabel : children}
    </button>
  );
}
