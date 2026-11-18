"use client";

import { useActionState, useId } from "react";
import { useSearchParams } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { login, type LoginState } from "@/app/admin/actions";
import { adminInputClass } from "@/components/admin/styles";

export function LoginForm() {
  const ids = useId();
  const next = useSearchParams().get("next") ?? "";
  const [state, formAction, pending] = useActionState<LoginState, FormData>(login, {});

  return (
    <form action={formAction} className="mt-8 flex flex-col gap-5">
      <input type="hidden" name="next" value={next} />
      {state.error && (
        <p
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/5 px-3.5 py-3 text-sm text-destructive"
        >
          <AlertCircle className="size-4 flex-none" aria-hidden="true" />
          {state.error}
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
          required
          className={adminInputClass}
        />
      </div>
      <div>
        <label htmlFor={`${ids}-password`} className="mb-2 block text-[15px] font-semibold">
          Password
        </label>
        <input
          id={`${ids}-password`}
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className={adminInputClass}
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
