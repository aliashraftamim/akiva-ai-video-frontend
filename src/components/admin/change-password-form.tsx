"use client";

import { useId, useState, type FormEvent } from "react";
import { clearSession } from "@/app/admin/actions";
import { api, isApiError } from "@/lib/api";
import { confirmPasswordError, newPasswordError } from "@/lib/password";
import { FormAlert, FormField } from "@/components/admin/form-parts";
import { primaryButtonClass } from "@/components/admin/styles";

type FieldErrors = { currentPassword?: string; newPassword?: string; confirm?: string };

export function ChangePasswordForm() {
  const id = useId();
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    const currentPassword = String(form.get("currentPassword") ?? "");
    const newPassword = String(form.get("newPassword") ?? "");
    const confirm = String(form.get("confirm") ?? "");

    const errors: FieldErrors = {
      currentPassword: currentPassword ? undefined : "Enter your current password.",
      newPassword: newPasswordError(newPassword),
      confirm: confirmPasswordError(newPassword, confirm),
    };
    setFieldErrors(errors);
    setError(undefined);
    if (errors.currentPassword || errors.newPassword || errors.confirm) return;

    setPending(true);
    try {
      await api.changePassword({ currentPassword, newPassword });
    } catch (err) {
      setPending(false);
      if (isApiError(err) && err.isUnauthorized) {
        await clearSession("/admin/account");
        return;
      }
      if (!isApiError(err)) setError("Something went wrong. Try again.");
      else if (err.status === 400 && (err.fieldErrors.currentPassword || err.fieldErrors.newPassword)) {
        setFieldErrors({
          currentPassword: err.fieldErrors.currentPassword?.[0],
          newPassword: err.fieldErrors.newPassword?.[0],
        });
      } else if (err.isRateLimited) setError("Too many attempts. Wait 15 minutes and try again.");
      else if (err.status === 0) setError(err.message);
      else setError("The server could not change your password. Try again in a moment.");
      return;
    }
    // The API signed out every session and cleared this cookie. Load the login page
    // fresh (not a client navigation) so the proxy and router caches see no session.
    window.location.replace("/admin/login?reset=1");
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      {error && <FormAlert tone="error">{error}</FormAlert>}
      <FormField
        id={`${id}-current`}
        label="Current password"
        name="currentPassword"
        type="password"
        autoComplete="current-password"
        required
        error={fieldErrors.currentPassword}
      />
      <FormField
        id={`${id}-new`}
        label="New password"
        name="newPassword"
        type="password"
        autoComplete="new-password"
        required
        error={fieldErrors.newPassword}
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
        At least 12 characters. Saving signs you out on every device, this one included; then sign in with
        the new password.
      </p>
      <div>
        <button type="submit" disabled={pending} className={primaryButtonClass}>
          {pending ? "Saving…" : "Change password"}
        </button>
      </div>
    </form>
  );
}
