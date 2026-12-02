"use client";

import { useActionState, type ReactNode } from "react";
import type { ActionState } from "@/lib/cms/action-utils";

type Action = (state: ActionState, formData: FormData) => Promise<ActionState>;

/**
 * Wraps a server action that returns a validation error. The form is not
 * remounted on error, so the editor's inputs keep what was typed.
 */
export function ActionForm({
  action,
  children,
  className,
}: {
  action: Action;
  children: ReactNode;
  className?: string;
}) {
  const [state, formAction] = useActionState(action, {});

  return (
    <form action={formAction} className={className}>
      {state.error ? (
        <p className="admin-flash admin-flash--error" role="alert">
          {state.error}
        </p>
      ) : null}
      {children}
    </form>
  );
}
