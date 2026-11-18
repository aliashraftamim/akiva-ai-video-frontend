import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/page-header";
import { BoxModeration } from "@/components/admin/box-moderation";
import { adminBoxes } from "@/lib/mock-admin";

export const metadata: Metadata = { title: "Boxes" };

export default function AdminBoxesPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8 lg:py-10">
      <AdminPageHeader
        title="Boxes"
        description="Review new submissions and manage every box in the collection."
      />
      <Suspense>
        <BoxModeration initialBoxes={adminBoxes} />
      </Suspense>
    </main>
  );
}
