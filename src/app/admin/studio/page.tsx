import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import { Notice } from "@/components/admin/Notice";
import { StudioLoader } from "@/components/admin/StudioLoader";
import { BlockRenderer } from "@/components/blocks/BlockRenderer";
import { loadAdminNav } from "@/lib/admin-nav";
import type { StudioData } from "@/lib/studio";
import { createClient } from "@/lib/supabase/server";
import type { EventPage, Resource, Secretariat, SocietySetting } from "@/types/database";

export const metadata: Metadata = { title: "Studio | Legacy MUN Society", robots: { index: false } };

export default function StudioPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh" aria-busy="true" />}>
      <Studio />
    </Suspense>
  );
}

async function Studio() {
  const nav = await loadAdminNav();
  if (!nav) return <AdminLoginForm />;
  if (!nav.isStudio) {
    return <Notice title="Studio access restricted" message="The Studio is for event editors and super admins." />;
  }

  const supabase = await createClient();
  const { ctx, events } = nav;
  const eventIds = events.map((e) => e.id);

  const [fullEventsRes, pagesRes, committeesRes, settingsRes, secretariatRes, resourcesRes] = await Promise.all([
    supabase.from("events").select("id, slug, name, status, theme, is_external").order("name"),
    eventIds.length
      ? supabase.from("event_pages").select("*").in("event_id", eventIds).order("sort_order")
      : Promise.resolve({ data: [] }),
    eventIds.length
      ? supabase
          .from("committee_portfolios")
          .select("id, event_id, slug, name, kind")
          .in("event_id", eventIds)
          .order("sort_order")
      : Promise.resolve({ data: [] }),
    ctx.isSuperAdmin ? supabase.from("society_settings").select("*").order("key") : Promise.resolve({ data: [] }),
    ctx.isSuperAdmin ? supabase.from("secretariat").select("*").order("sort_order") : Promise.resolve({ data: [] }),
    ctx.isSuperAdmin
      ? supabase.from("resources").select("*").is("event_id", null).order("sort_order")
      : Promise.resolve({ data: [] }),
  ]);

  const studio: StudioData = {
    isSuperAdmin: ctx.isSuperAdmin,
    events: (fullEventsRes.data ?? []) as StudioData["events"],
    pages: (pagesRes.data ?? []) as EventPage[],
    committees: (committeesRes.data ?? []) as StudioData["committees"],
    settings: (settingsRes.data ?? []) as SocietySetting[],
    secretariat: (secretariatRes.data ?? []) as Secretariat[],
    resources: (resourcesRes.data ?? []) as Resource[],
  };

  return (
    <>
      {/* Keep BlockRenderer in this route's RSC graph so its client components (e.g. EditorialMotion) are in the React Client Manifest for renderPreview. */}
      <BlockRenderer blocks={[]} context={{ eventId: "", eventSlug: "", committeeId: null }} />
      <StudioLoader data={studio} />
    </>
  );
}
