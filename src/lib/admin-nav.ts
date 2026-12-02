import { cache } from "react";
import { getStaffContext, type StaffContext } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";
import type { AppRole } from "@/types/database";

export interface AdminNavData {
  ctx: StaffContext;
  roles: AppRole[];
  isStudio: boolean;
  chairing: { id: string; name: string }[];
  crisis: { id: string; name: string }[];
  events: { id: string; slug: string; name: string; status: string }[];
}

/** Per-request memoized: the shell and the dashboard share one set of queries. */
export const loadAdminNav = cache(async (): Promise<AdminNavData | null> => {
  const supabase = await createClient();
  const ctx = await getStaffContext(supabase);
  if (!ctx || ctx.roles.length === 0) return null;

  const roles = [...new Set(ctx.roles.map((r) => r.role))];
  const isStudio = ctx.isSuperAdmin || roles.includes("event_editor");

  const [chairRes, crisisRes, eventsRes] = await Promise.all([
    supabase.from("committee_portfolios").select("id, name").eq("chair_user_id", ctx.userId).order("name"),
    supabase.from("committee_portfolios").select("id, name").eq("crisis_director_user_id", ctx.userId).order("name"),
    isStudio
      ? supabase.from("events").select("id, slug, name, status").order("name")
      : Promise.resolve({ data: [] }),
  ]);

  return {
    ctx,
    roles,
    isStudio,
    chairing: chairRes.data ?? [],
    crisis: crisisRes.data ?? [],
    events: (eventsRes.data ?? []) as AdminNavData["events"],
  };
});
