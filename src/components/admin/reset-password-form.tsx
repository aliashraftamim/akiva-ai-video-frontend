"use client";

import { useId, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { api, isApiError } from "@/lib/api";
import { confirmPasswordError, newPasswordError } from "@/lib/password";
import { FormAlert, FormField, submitButtonClass, textLinkClass } from "@/components/admin/form-parts";

type FieldErrors = { password?: string; confirm?: string };

function RequestNewLink() {
  return (
    <Link href="/admin/forgot-password" className={textLinkClass}>
      Request a new link
    </Link>
  );
}

export function ResetPasswordForm() {
  const id = useId();
  const token = useSearchParams().get("token") ?? "";
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string>();
  const [linkInvalid, setLinkInvalid] = useState(false);
  const [pending, setPending] = useState(false);

  if (!token || linkInvalid) {
    return (
      <div className="mt-8">
        <FormAlert tone="error">
          {token ? "This reset link is invalid, already used or expired." : "This reset link is incomplete."}{" "}
          <RequestNewLink />.
        </FormAlert>
      </div>
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") ?? "");
    const confirm = String(form.get("confirm") ?? "");

    const errors: FieldErrors = {
      password: newPasswordError(password),
      confirm: confirmPasswordError(password, confirm),
    };
    setFieldErrors(errors);
    setError(undefined);
    if (errors.password || errors.confirm) return;

    setPending(true);
    try {
      await api.resetPassword({ token, password });
    } catch (err) {
      setPending(false);
      if (!isApiError(err)) setError("Something went wrong. Try again.");
      else if (err.status === 400 && err.fieldErrors.password?.[0]) {
        setFieldErrors({ password: err.fieldErrors.password[0] });
      } else if (err.status === 400) setLinkInvalid(true);
      else if (err.isRateLimited) setError("Too many attempts. Wait 15 minutes and try again.");
      else if (err.status === 0) setError(err.message);
      else setError("The server could not reset your password. Try again in a moment.");
      return;
    }
    // The API cleared any session cookie; load the login page fresh so the proxy sees that.
    window.location.replace("/admin/login?reset=1");
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-8 flex flex-col gap-5">
      {error && <FormAlert tone="error">{error}</FormAlert>}
      <FormField
        id={`${id}-password`}
        label="New password"
        name="password"
        type="password"
        autoComplete="new-password"
        required
        error={fieldErrors.password}
      />
      <FormField
        id={`${id}-confirm`}
        label="Confirm new password"
        name="confirm"
        type="password"
        autoComplete="new-password"
        required
        error={fieldErrors.confirm}
      />
      <p className="-mt-2 text-sm text-muted-foreground">
        At least 12 characters. Saving signs out every device that is signed in.
      </p>
      <button type="submit" disabled={pending} className={submitButtonClass}>
        {pending ? "Saving…" : "Set new password"}
      </button>
    </form>
  );
}
