import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminBoxResults, AdminBoxResultsSkeleton } from "@/components/admin/admin-box-results";
import { AdminPageHeader } from "@/components/admin/page-header";

export const metadata: Metadata = { title: "Boxes" };

export default function AdminBoxesPage({ searchParams }: PageProps<"/admin/boxes">) {
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8 lg:py-10">
      <AdminPageHeader
        title="Boxes"
        description="Review new submissions and manage every box in the collection."
      />
      <Suspense fallback={<AdminBoxResultsSkeleton />}>
        <AdminBoxResults searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
