import type { Metadata } from "next";
import { AdminNav } from "@/components/admin/admin-nav";
import { adminBoxes } from "@/lib/mock-admin";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Admin · APVID.COM" },
  robots: { index: false, follow: false },
};

export default function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  const pendingCount = adminBoxes.filter((box) => box.status === "PENDING").length;
  return (
    <div className="flex flex-1 flex-col bg-neutral-50 lg:flex-row dark:bg-background">
      <AdminNav pendingCount={pendingCount} />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
