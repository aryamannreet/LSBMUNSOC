import type { SupabaseClient } from "@supabase/supabase-js";
import type { AppRole, Database } from "@/types/database";

/**
 * Whether the signed-in user may manage applications for `eventId`.
 * Mirrors the RLS helpers: a global `super_admin`, or an `event_editor`
 * scoped to the event (or global). RLS remains the real gate; this lets the UI
 * and server actions fail early with a clear message.
 */
export async function canManageEvent(
  supabase: SupabaseClient<Database>,
  eventId: string,
): Promise<{ allowed: boolean; signedIn: boolean }> {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { allowed: false, signedIn: false };

  const { data } = await supabase
    .from("user_roles")
    .select("role, event_id")
    .eq("user_id", auth.user.id);

  const allowed = (data ?? []).some(
    (r) =>
      (r.role === "super_admin" && r.event_id === null) ||
      (r.role === "event_editor" && (r.event_id === null || r.event_id === eventId)),
  );
  return { allowed, signedIn: true };
}

export type CommitteeAccess =
  | { status: "signed_out" }
  | { status: "not_found" }
  | { status: "forbidden"; userId: string }
  | { status: "ok"; userId: string; isStaff: boolean };

/**
 * Whether the signed-in user may run a committee's live console. `runner`
 * selects which assigned seat counts: the chair or the crisis director.
 * Super admins and event editors always pass. RLS remains the real gate.
 */
export async function getCommitteeAccess(
  supabase: SupabaseClient<Database>,
  committeeId: string,
  runner: "chair" | "crisis_director",
): Promise<CommitteeAccess> {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { status: "signed_out" };
  const userId = auth.user.id;

  const { data: committee } = await supabase
    .from("committee_portfolios")
    .select("event_id, chair_user_id, crisis_director_user_id")
    .eq("id", committeeId)
    .maybeSingle();
  if (!committee) return { status: "not_found" };

  const { data: roles } = await supabase
    .from("user_roles")
    .select("role, event_id")
    .eq("user_id", userId);
  const isStaff = (roles ?? []).some(
    (r) =>
      (r.role === "super_admin" && r.event_id === null) ||
      (r.role === "event_editor" && (r.event_id === null || r.event_id === committee.event_id)),
  );
  const seat = runner === "chair" ? committee.chair_user_id : committee.crisis_director_user_id;
  return isStaff || seat === userId
    ? { status: "ok", userId, isStaff }
    : { status: "forbidden", userId };
}

export interface StaffContext {
  userId: string;
  roles: { role: AppRole; event_id: string | null }[];
  isSuperAdmin: boolean;
}

/** Signed-in user's roles, or null when signed out. RLS remains the real gate. */
export async function getStaffContext(
  supabase: SupabaseClient<Database>,
): Promise<StaffContext | null> {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;
  const { data } = await supabase
    .from("user_roles")
    .select("role, event_id")
    .eq("user_id", auth.user.id);
  const roles = (data ?? []) as StaffContext["roles"];
  return {
    userId: auth.user.id,
    roles,
    isSuperAdmin: roles.some((r) => r.role === "super_admin" && r.event_id === null),
  };
}

/** Super admins, plus event editors scoped to `eventId` (or global). */
export function canEditEvent(ctx: StaffContext, eventId: string): boolean {
  return (
    ctx.isSuperAdmin ||
    ctx.roles.some(
      (r) => r.role === "event_editor" && (r.event_id === null || r.event_id === eventId),
    )
  );
}
