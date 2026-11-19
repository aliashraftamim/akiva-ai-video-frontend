import type { ComponentProps, ReactNode } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { PasswordInput } from "@/components/admin/password-input";
import { adminInputClass } from "@/components/admin/styles";
import { cn } from "@/lib/utils";

/** Form-level message: `error` is announced as an alert, `success` as a status update. */
export function FormAlert({ tone, children }: { tone: "error" | "success"; children: ReactNode }) {
  const Icon = tone === "error" ? AlertCircle : CheckCircle2;
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2 rounded-xl border px-3.5 py-3 text-sm",
        tone === "error"
          ? "border-destructive/30 bg-destructive/5 text-destructive"
          : "border-green-600/30 bg-green-600/5 text-green-800 dark:text-green-300",
      )}
    >
      <Icon className="mt-0.5 size-4 flex-none" aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}

/** Labelled input with an optional per-field error and an extra element beside the label. */
export function FormField({
  id,
  label,
  error,
  labelAction,
  type,
  ...inputProps
}: Omit<ComponentProps<"input">, "id" | "className"> & {
  id: string;
  label: string;
  error?: string;
  labelAction?: ReactNode;
}) {
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="block text-[15px] font-semibold">
          {label}
        </label>
        {labelAction}
      </div>
      {type === "password" ? (
        <PasswordInput
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          {...inputProps}
        />
      ) : (
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={adminInputClass}
          type={type}
          {...inputProps}
        />
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

export const submitButtonClass =
  "mt-1 h-12 rounded-xl bg-foreground font-semibold text-background transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-60";

export const textLinkClass =
  "font-medium text-foreground underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-brand";
