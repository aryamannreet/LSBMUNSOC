import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import { Notice } from "@/components/admin/Notice";
import { SignOutButton } from "@/components/admin/SignOutButton";
import { StudioLoader } from "@/components/admin/StudioLoader";
import { BlockRenderer } from "@/components/blocks/BlockRenderer";
import { getStaffContext } from "@/lib/admin";
import type { StudioData } from "@/lib/studio";
import { createClient } from "@/lib/supabase/server";
import type {
  AppRole,
  EventPage,
  Resource,
  Secretariat,
  SocietySetting,
} from "@/types/database";

export const metadata: Metadata = { title: "Admin | Legacy MUN Society", robots: { index: false } };

const ROLE_LABEL: Record<AppRole, string> = {
  super_admin: "Super admin",
  event_editor: "Event editor",
  chair: "Chair",
  crisis_director: "Crisis director",
  ipc_press: "International Press Corps",
};

export default function AdminPage() {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" aria-busy="true" />}>
      <Admin />
    </Suspense>
  );
}

function Card({ href, eyebrow, title }: { href: string; eyebrow: string; title: string }) {
  return (
    <Link
      href={href}
      className="surface-card group block p-5 transition-colors duration-200 hover:border-primary"
    >
      <p className="meta-mono text-ink/60">{eyebrow}</p>
      <p className="mt-2 font-serif text-xl font-bold text-primary">{title}</p>
      <div className="mt-4 h-0.5 w-8 bg-accent transition-all duration-200 group-hover:w-16" />
    </Link>
  );
}

async function Admin() {
  const supabase = await createClient();
  const ctx = await getStaffContext(supabase);
  if (!ctx) { return <AdminLoginForm />; }
  if (ctx.roles.length === 0) {
    return (
      <Notice
        title="No role assigned"
        message="Your account has no admin role yet. Ask a super admin to assign one."
      />
    );
  }

  const roleSet = new Set(ctx.roles.map((r) => r.role));
  const isStudio = ctx.isSuperAdmin || roleSet.has("event_editor");

  const [chairRes, crisisRes, eventsRes] = await Promise.all([
    supabase
      .from("committee_portfolios")
      .select("id, name, event_id")
      .eq("chair_user_id", ctx.userId)
      .order("name"),
    supabase
      .from("committee_portfolios")
      .select("id, name, event_id")
      .eq("crisis_director_user_id", ctx.userId)
      .order("name"),
    isStudio
      ? supabase.from("events").select("id, slug, name, status, theme, is_external").order("name")
      : Promise.resolve({ data: [] }),
  ]);
  const chairing = chairRes.data ?? [];
  const crisis = crisisRes.data ?? [];
  const events = (eventsRes.data ?? []) as StudioData["events"];

  let studio: StudioData | null = null;
  if (isStudio) {
    const eventIds = events.map((e) => e.id);
    const [pagesRes, committeesRes, settingsRes, secretariatRes, resourcesRes] = await Promise.all([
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
      ctx.isSuperAdmin
        ? supabase.from("secretariat").select("*").order("sort_order")
        : Promise.resolve({ data: [] }),
      ctx.isSuperAdmin
        ? supabase.from("resources").select("*").is("event_id", null).order("sort_order")
        : Promise.resolve({ data: [] }),
    ]);
    studio = {
      isSuperAdmin: ctx.isSuperAdmin,
      events,
      pages: (pagesRes.data ?? []) as EventPage[],
      committees: (committeesRes.data ?? []) as StudioData["committees"],
      settings: (settingsRes.data ?? []) as SocietySetting[],
      secretariat: (secretariatRes.data ?? []) as Secretariat[],
      resources: (resourcesRes.data ?? []) as Resource[],
    };
  }

  const showOperations =
    roleSet.has("ipc_press") || chairing.length > 0 || crisis.length > 0 || (isStudio && events.length > 0);

  return (
    <main className="mx-auto w-full max-w-[1800px] px-4 py-8 md:px-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="meta-mono text-ink/60">Legacy MUN Society</p>
          <h1 className="mt-2 font-serif text-4xl font-bold text-primary">Admin</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <ul className="flex flex-wrap gap-2" aria-label="Your roles">
            {[...roleSet].map((role) => (
              <li key={role} className="meta-mono border border-[#E2E8F0] bg-white px-3 py-1.5 text-ink/70">
                {ROLE_LABEL[role]}
              </li>
            ))}
          </ul>
          <SignOutButton />
        </div>
      </header>
      <div className="accent-rule my-5 w-16" />

      {showOperations && (
        <section aria-labelledby="ops-heading" className="mb-10">
          <h2 id="ops-heading" className="meta-mono mb-4 text-ink/60">
            Operations
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {roleSet.has("ipc_press") && <Card href="/admin/press" eyebrow="Press" title="Press desk" />}
            {chairing.map((c) => (
              <Card key={`chair-${c.id}`} href={`/admin/chair/${c.id}`} eyebrow="Chair console" title={c.name} />
            ))}
            {crisis.map((c) => (
              <Card key={`crisis-${c.id}`} href={`/admin/crisis/${c.id}`} eyebrow="Crisis room" title={c.name} />
            ))}
            {isStudio &&
              events.map((e) => (
                <Card
                  key={`alloc-${e.id}`}
                  href={`/admin/events/${e.slug}/allocations`}
                  eyebrow="Applications & allotment"
                  title={e.name}
                />
              ))}
          </div>
        </section>
      )}

      {studio ? (
        <section aria-labelledby="studio-heading">
          <h2 id="studio-heading" className="meta-mono mb-4 text-ink/60">
            Studio
          </h2>
          {/* Keep BlockRenderer in /admin's RSC graph so its client components (e.g. EditorialMotion) are in the React Client Manifest for renderPreview. */}
          <BlockRenderer blocks={[]} context={{ eventId: "", eventSlug: "", committeeId: null }} />
          <StudioLoader data={studio} />
        </section>
      ) : (
        !showOperations && (
          <Notice title="Nothing assigned" message="Your role has no committee or event assigned yet." />
        )
      )}
    </main>
  );
}
