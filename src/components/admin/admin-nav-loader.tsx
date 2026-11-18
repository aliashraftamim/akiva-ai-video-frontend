import { AdminNav } from "@/components/admin/admin-nav";
import { adminFetchInit } from "@/lib/admin-request";
import { api } from "@/lib/api";

/** Pending boxes for the nav badge; 0 when the count cannot be loaded. */
export async function loadPendingCount(): Promise<number> {
  try {
    const { total } = await api.admin.listBoxes({ status: "PENDING", pageSize: 1 }, await adminFetchInit());
    return total;
  } catch {
    // The badge is a hint; the page itself shows any load error.
    return 0;
  }
}

/** Admin nav with the live pending count. Render inside `<Suspense>` (reads cookies). */
export async function AdminNavLoader() {
  return <AdminNav pendingCount={await loadPendingCount()} />;
}
