import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthCard } from "@/components/admin/auth-card";
import { LoginForm } from "@/components/admin/login-form";

export const metadata: Metadata = {
  title: "Admin sign in",
  robots: { index: false, follow: false },
};

export default function AdminLoginPage() {
  return (
    <AuthCard title="Admin sign in" description="Manage the collection, articles and click stats.">
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthCard>
  );
}
