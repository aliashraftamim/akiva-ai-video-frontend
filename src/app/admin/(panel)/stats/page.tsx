import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminStatsResults, AdminStatsResultsSkeleton } from "@/components/admin/admin-stats-results";
import { AdminPageHeader } from "@/components/admin/page-header";

export const metadata: Metadata = { title: "Stats" };

export default function AdminStatsPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8 lg:py-10">
      <AdminPageHeader title="Stats" description="Verified clicks across the collection." />
      <Suspense fallback={<AdminStatsResultsSkeleton />}>
        <AdminStatsResults />
      </Suspense>
    </main>
  );
}
