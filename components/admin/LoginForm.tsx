"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

export function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPending(true);

    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "");
    const password = String(form.get("password") ?? "");

    try {
      const response = await fetch("/api/auth/sign-in/email", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      if (!response.ok) {
        setError("Email or password is incorrect.");
        return;
      }

      router.push("/admin");
      router.refresh();
    } catch {
      setError("Could not reach the auth service. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="admin-login__card">
      <p className="admin-eyebrow">{"// private area"}</p>
      <h1 className="admin-login__title">sign in</h1>
      <p className="admin-login__lede">
        The notes, projects and profile are managed here. This screen is for the
        site owner only.
      </p>

      <form className="admin-form" onSubmit={onSubmit}>
        <div className="admin-field">
          <label className="admin-field__label" htmlFor="email">
            email
          </label>
          <input
            className="admin-field__input"
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            required
          />
        </div>

        <div className="admin-field">
          <label className="admin-field__label" htmlFor="password">
            password
          </label>
          <input
            className="admin-field__input"
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
        </div>

        {error ? (
          <p className="admin-flash admin-flash--error" role="alert">
            {error}
          </p>
        ) : null}

        <button
          className="admin-btn admin-btn--primary"
          type="submit"
          disabled={pending}
        >
          {pending ? "signing in…" : "sign in"}
        </button>
      </form>

      <p className="admin-login__note">
        Public registration is disabled. Access is limited to the site owner.
      </p>
    </div>
  );
}
