import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminNav } from "@/components/admin/admin-nav";
import { AdminNavLoader } from "@/components/admin/admin-nav-loader";
import { SessionGuard } from "@/components/admin/session-guard";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Admin · APVID.COM" },
  robots: { index: false, follow: false },
};

export default function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col bg-neutral-50 lg:flex-row dark:bg-background">
      <SessionGuard />
      <Suspense fallback={<AdminNav pendingCount={0} />}>
        <AdminNavLoader />
      </Suspense>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
