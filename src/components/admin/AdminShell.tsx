import type { ReactNode } from "react";
import { AdminNav, type NavSection } from "@/components/admin/AdminNav";
import { loadAdminNav } from "@/lib/admin-nav";
import type { AppRole } from "@/types/database";

export const ROLE_LABEL: Record<AppRole, string> = {
  super_admin: "Super admin",
  event_editor: "Event editor",
  chair: "Chair",
  crisis_director: "Crisis director",
  ipc_press: "Press corps",
};

/** Sidebar frame for signed-in staff. Signed-out and role-less visitors get the bare page (login / notice). */
export async function AdminShell({ children }: { children: ReactNode }) {
  const nav = await loadAdminNav();
  if (!nav) return <>{children}</>;

  const sections: NavSection[] = [{ label: "Workspace", items: [{ href: "/admin", label: "Overview", icon: "overview" }] }];
  if (nav.isStudio) {
    sections[0].items.push({ href: "/admin/studio", label: "Studio", icon: "studio" });
    sections[0].items.push({ href: "/admin/media", label: "Media", icon: "media" });
  }

  const ops: NavSection["items"] = [];
  if (nav.roles.includes("ipc_press")) ops.push({ href: "/admin/press", label: "Press desk", icon: "press" });
  for (const c of nav.chairing) ops.push({ href: `/admin/chair/${c.id}`, label: `${c.name} · Chair`, icon: "chair" });
  for (const c of nav.crisis) ops.push({ href: `/admin/crisis/${c.id}`, label: `${c.name} · Crisis`, icon: "crisis" });
  if (ops.length > 0) sections.push({ label: "Live operations", items: ops });

  if (nav.isStudio && nav.events.length > 0) {
    sections.push({
      label: "Applications",
      items: nav.events.map((e) => ({
        href: `/admin/events/${e.slug}/allocations`,
        label: e.name,
        icon: "applications" as const,
      })),
    });
  }

  return (
    <AdminNav sections={sections} roleLabels={nav.roles.map((r) => ROLE_LABEL[r])}>
      {children}
    </AdminNav>
  );
}
