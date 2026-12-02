import { Suspense, type ReactNode } from "react";
import { AdminShell } from "@/components/admin/AdminShell";

/** `admin-theme` applies the same navy palette as the Main Hub home page (see globals.css). */
export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="admin-theme min-h-dvh">
      <Suspense fallback={<div className="min-h-dvh" aria-busy="true" />}>
        <AdminShell>{children}</AdminShell>
      </Suspense>
    </div>
  );
}
