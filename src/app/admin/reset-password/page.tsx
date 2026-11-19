import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthCard } from "@/components/admin/auth-card";
import { ResetPasswordForm } from "@/components/admin/reset-password-form";

export const metadata: Metadata = {
  title: "Set a new password",
  robots: { index: false, follow: false },
  // The token is in the URL; never send it to another site in a Referer header.
  referrer: "no-referrer",
};

export default function ResetPasswordPage() {
  return (
    <AuthCard title="Set a new password" description="Choose a new password for the admin account.">
      {/* useSearchParams() reads the token at request time. */}
      <Suspense>
        <ResetPasswordForm />
      </Suspense>
    </AuthCard>
  );
}
