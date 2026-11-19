import type { Metadata } from "next";
import { ChangePasswordForm } from "@/components/admin/change-password-form";
import { AdminPageHeader } from "@/components/admin/page-header";

export const metadata: Metadata = { title: "Account" };

export default function AdminAccountPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8 lg:py-10">
      <AdminPageHeader title="Account" description="Change the password for the admin login." />
      <section className="mt-8 max-w-lg rounded-2xl border bg-card p-6 shadow-sm sm:p-8">
        <h2 className="mb-6 font-heading text-lg font-semibold">Change password</h2>
        <ChangePasswordForm />
      </section>
    </main>
  );
}
