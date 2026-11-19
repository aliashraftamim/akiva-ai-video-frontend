"use client";

import { useId, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { api } from "@/lib/api";
import { loginErrorMessage, safeAdminPath } from "@/lib/admin-session";
import { FormAlert, textLinkClass } from "@/components/admin/form-parts";
import { PasswordInput } from "@/components/admin/password-input";
import { adminInputClass } from "@/components/admin/styles";

// Dev-only prefill from frontend/.env.local; the branch is dropped from production builds.
const devDefaults =
  process.env.NODE_ENV === "development"
    ? {
        email: process.env.NEXT_PUBLIC_DEV_ADMIN_EMAIL,
        password: process.env.NEXT_PUBLIC_DEV_ADMIN_PASSWORD,
      }
    : {};

export function LoginForm() {
  const ids = useId();
  const searchParams = useSearchParams();
  const next = searchParams.get("next");
  // Set by the reset password page after a successful reset.
  const justReset = searchParams.get("reset") === "1";
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    if (!email || !password) {
      setError("Enter your email and password.");
      return;
    }

    setPending(true);
    setError(undefined);
    try {
      // The API sets the httpOnly apvid_token cookie; src/proxy.ts sees it on the next request.
      await api.login({ email, password });
    } catch (err) {
      setError(loginErrorMessage(err));
      setPending(false);
      return;
    }
    // The external API changed the cookie without invalidating Next's client cache.
    // Start a fresh document so cached anonymous redirects cannot win navigation.
    window.location.replace(safeAdminPath(next));
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-8 flex flex-col gap-5">
      {justReset && !error && (
        <FormAlert tone="success">Password updated. Sign in with your new password.</FormAlert>
      )}
      {error && (
        <p
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/5 px-3.5 py-3 text-sm text-destructive"
        >
          <AlertCircle className="size-4 flex-none" aria-hidden="true" />
          {error}
        </p>
      )}
      <div>
        <label htmlFor={`${ids}-email`} className="mb-2 block text-[15px] font-semibold">
          Email
        </label>
        <input
          id={`${ids}-email`}
          name="email"
          type="email"
          autoComplete="username"
          defaultValue={devDefaults.email}
          required
          className={adminInputClass}
        />
      </div>
      <div>
        <div className="mb-2 flex items-baseline justify-between gap-3">
          <label htmlFor={`${ids}-password`} className="block text-[15px] font-semibold">
            Password
          </label>
          <Link href="/admin/forgot-password" className={`text-sm ${textLinkClass}`}>
            Forgot password?
          </Link>
        </div>
        <PasswordInput
          id={`${ids}-password`}
          name="password"
          autoComplete="current-password"
          defaultValue={devDefaults.password}
          required
        />
      </div>
      <button
        type="submit"
        disabled={pending}
        className="mt-1 h-12 rounded-xl bg-foreground font-semibold text-background transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-60"
      >
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
