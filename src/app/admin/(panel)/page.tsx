import { Suspense } from "react";
import {
  DashboardQueue,
  DashboardQueueSkeleton,
  DashboardTiles,
  DashboardTilesSkeleton,
} from "@/components/admin/dashboard-sections";
import { AdminPageHeader } from "@/components/admin/page-header";

export default function AdminDashboardPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8 lg:py-10">
      <AdminPageHeader title="Dashboard" description="An overview of the central repository." />
      <Suspense fallback={<DashboardTilesSkeleton />}>
        <DashboardTiles />
      </Suspense>
      <Suspense fallback={<DashboardQueueSkeleton />}>
        <DashboardQueue />
      </Suspense>
    </main>
  );
}
