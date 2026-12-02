"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function SignOutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  return (
    <button
      type="button"
      disabled={pending}
      onClick={async () => {
        setPending(true);
        try {
          const response = await fetch("/api/auth/sign-out", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: "{}",
          });
          if (!response.ok) {
            setPending(false);
            return;
          }
        } catch {
          setPending(false);
          return;
        }
        router.push("/admin/login");
        router.refresh();
      }}
    >
      {pending ? "signing out…" : "sign out"}
    </button>
  );
}
