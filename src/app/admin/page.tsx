import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import { Notice } from "@/components/admin/Notice";
import { PageHeader } from "@/components/admin/PageHeader";
import { loadAdminNav } from "@/lib/admin-nav";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Admin | Legacy MUN Society", robots: { index: false } };

export default function AdminPage() {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" aria-busy="true" />}>
      <Admin />
    </Suspense>
  );
}

function ActionCard({
  href,
  eyebrow,
  title,
  note,
  live,
}: {
  href: string;
  eyebrow: string;
  title: string;
  note?: string;
  live?: boolean;
}) {
  return (
    <Link
      href={href}
      className="surface-card group flex flex-col justify-between p-5 transition-colors duration-200 hover:border-primary"
    >
      <div>
        <div className="flex items-center justify-between gap-2">
          <p className="meta-mono flex items-center gap-2 text-ink/55">
            {live && <span aria-hidden="true" className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />}
            {eyebrow}
          </p>
          <ArrowUpRight
            size={15}
            aria-hidden="true"
            className="text-ink/30 transition-colors duration-200 group-hover:text-primary"
          />
        </div>
        <p className="mt-3 font-serif text-xl font-normal text-primary">{title}</p>
        {note && <p className="mt-1 text-sm text-ink/65">{note}</p>}
      </div>
      <div className="mt-5 h-0.5 w-8 bg-accent transition-all duration-200 group-hover:w-16" />
    </Link>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-10">
      <h2 className="meta-mono mb-3 text-ink/55">{title}</h2>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{children}</div>
    </section>
  );
}

async function Admin() {
  const nav = await loadAdminNav();
  if (!nav) {
    // Distinguish signed-out from signed-in without a role.
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    if (!data.user) return <AdminLoginForm />;
    return (
      <Notice
        title="No role assigned"
        message="Your account has no admin role yet. Ask a super admin to assign one."
      />
    );
  }

  const { isStudio, roles, chairing, crisis, events } = nav;
  const hasLive = roles.includes("ipc_press") || chairing.length > 0 || crisis.length > 0;

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8 md:px-8 md:py-10">
      <PageHeader
        eyebrow="Overview"
        title="What would you like to do?"
        description="Everything you can manage is below. Use the menu on the left to jump between areas at any time."
      />

      {isStudio && (
        <Section title="Build & publish">
          <ActionCard
            href="/admin/studio"
            eyebrow="Studio"
            title="Edit pages & themes"
            note="Pages, blocks, menus, theme tokens and live preview."
          />
        </Section>
      )}

      {hasLive && (
        <Section title="Live operations">
          {roles.includes("ipc_press") && (
            <ActionCard href="/admin/press" eyebrow="Press" title="Press desk" note="Write and publish articles." live />
          )}
          {chairing.map((c) => (
            <ActionCard key={`chair-${c.id}`} href={`/admin/chair/${c.id}`} eyebrow="Chair console" title={c.name} live />
          ))}
          {crisis.map((c) => (
            <ActionCard key={`crisis-${c.id}`} href={`/admin/crisis/${c.id}`} eyebrow="Crisis room" title={c.name} live />
          ))}
        </Section>
      )}

      {isStudio && events.length > 0 && (
        <Section title="Applications & allotment">
          {events.map((e) => (
            <ActionCard
              key={e.id}
              href={`/admin/events/${e.slug}/allocations`}
              eyebrow={e.status}
              title={e.name}
              note="Review applicants and allot portfolios."
            />
          ))}
          {events.map((e) => (
            <ActionCard
              key={`forms-${e.id}`}
              href={`/admin/events/${e.slug}/forms`}
              eyebrow="Forms"
              title={`${e.name} forms`}
              note="Create and remove application forms."
            />
          ))}
        </Section>
      )}

      {!isStudio && !hasLive && (
        <Notice title="Nothing assigned" message="Your role has no committee or event assigned yet." />
      )}
    </main>
  );
}
