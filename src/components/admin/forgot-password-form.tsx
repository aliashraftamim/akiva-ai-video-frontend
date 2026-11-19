"use client";

import { useId, useState, type FormEvent } from "react";
import Link from "next/link";
import { api, isApiError } from "@/lib/api";
import { FormAlert, FormField, submitButtonClass, textLinkClass } from "@/components/admin/form-parts";

/** Message for a failed `POST /api/v1/auth/forgot-password`. */
export function forgotPasswordErrorMessage(error: unknown) {
  if (!isApiError(error)) return "Something went wrong. Try again.";
  if (error.status === 400) return "Enter a valid email address.";
  if (error.isRateLimited) return "Too many reset requests. Wait 15 minutes and try again.";
  if (error.status === 0) return error.message;
  return "The server could not send the link. Try again in a moment.";
}

export function ForgotPasswordForm() {
  const id = useId();
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);
  const [sentTo, setSentTo] = useState<string>();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const email = String(new FormData(event.currentTarget).get("email") ?? "").trim();
    if (!email) {
      setError("Enter your email.");
      return;
    }

    setPending(true);
    setError(undefined);
    try {
      await api.forgotPassword({ email });
      setSentTo(email);
    } catch (err) {
      setError(forgotPasswordErrorMessage(err));
    } finally {
      setPending(false);
    }
  }

  if (sentTo) {
    return (
      <div className="mt-8 flex flex-col gap-5">
        {/* The API answers the same for any address, so this cannot confirm the email is the admin's. */}
        <FormAlert tone="success">
          If <strong className="font-semibold">{sentTo}</strong> is the admin email, a reset link is on its way.
          It works once, for 30 minutes.
        </FormAlert>
        <p className="text-sm text-muted-foreground">
          No email after a few minutes? Check spam, or{" "}
          <button type="button" onClick={() => setSentTo(undefined)} className={textLinkClass}>
            try again
          </button>
          .
        </p>
        <Link href="/admin/login" className={`text-sm ${textLinkClass}`}>
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-8 flex flex-col gap-5">
      {error && <FormAlert tone="error">{error}</FormAlert>}
      <FormField id={`${id}-email`} label="Email" name="email" type="email" autoComplete="username" required />
      <button type="submit" disabled={pending} className={submitButtonClass}>
        {pending ? "Sending…" : "Send reset link"}
      </button>
      <Link href="/admin/login" className={`text-center text-sm ${textLinkClass}`}>
        Back to sign in
      </Link>
    </form>
  );
}
