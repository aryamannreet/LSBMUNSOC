import { Suspense } from "react";
import { PageHeader } from "@/components/admin/PageHeader";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  DelegateTable,
  EbTable,
  type AdminCommittee,
  type DelegateRowData,
  type EbRowData,
} from "@/components/admin/AllocationsTable";
import { AddApplication } from "@/components/admin/AddApplication";
import { canManageEvent } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";
import type { ApplicationStatus } from "@/types/database";

type Props = PageProps<"/admin/events/[slug]/allocations">;

export const metadata: Metadata = { title: "Allocations", robots: { index: false } };

const PAGE_LIMIT = 200;
const FILTERS: (ApplicationStatus | "all")[] = [
  "all",
  "pending",
  "shortlisted",
  "accepted",
  "waitlisted",
  "rejected",
];

export default function AllocationsPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" aria-busy="true" />}>
      <Allocations params={params} searchParams={searchParams} />
    </Suspense>
  );
}

function Notice({ title, message }: { title: string; message: string }) {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-20">
      <div role="status" className="surface-card p-8">
        <h1 className="font-serif text-2xl font-normal text-primary">{title}</h1>
        <p className="mt-2 text-sm text-ink/75">{message}</p>
      </div>
    </main>
  );
}

async function Allocations({ params, searchParams }: Pick<Props, "params" | "searchParams">) {
  const { slug } = await params;
  const sp = await searchParams;
  const view = sp.view === "eb" ? "eb" : "delegates";
  const rawStatus = Array.isArray(sp.status) ? sp.status[0] : sp.status;
  const status: ApplicationStatus | "all" =
    FILTERS.includes(rawStatus as ApplicationStatus | "all") || rawStatus === "allotted"
      ? ((rawStatus as ApplicationStatus | "all") ?? "all")
      : "all";

  const supabase = await createClient();

  // Admin sees drafts too (events_staff_read), so no draft filter here.
  const { data: event } = await supabase
    .from("events")
    .select("id, slug, name")
    .eq("slug", slug)
    .maybeSingle();
  if (!event) notFound();

  const access = await canManageEvent(supabase, event.id);
  if (!access.signedIn) {
    return <Notice title="Sign in required" message="Sign in with an event editor account to review applications." />;
  }
  if (!access.allowed) {
    return <Notice title="Access restricted" message="Your account cannot manage applications for this event." />;
  }

  const href = (v: string, s: string) => {
    const q = new URLSearchParams({ view: v });
    if (s !== "all") q.set("status", s);
    return `/admin/events/${event.slug}/allocations?${q.toString()}`;
  };

  const statusFilters = view === "delegates" ? [...FILTERS, "allotted" as const] : FILTERS;

  let table: React.ReactNode;
  let count = 0;

  if (view === "delegates") {
    const [{ data: committees }, appsRes] = await Promise.all([
      supabase
        .from("committee_portfolios")
        .select("id, name, portfolios")
        .eq("event_id", event.id)
        .order("sort_order", { ascending: true }),
      (() => {
        let q = supabase
          .from("delegate_applications")
          .select(
            "id, full_name, email, school, grade, status, experience, committee_id, committee_preferences, portfolio_preferences, allocated_portfolio, answers, created_at",
          )
          .eq("event_id", event.id)
          .order("created_at", { ascending: true })
          .limit(PAGE_LIMIT);
        if (status !== "all") q = q.eq("status", status);
        return q;
      })(),
    ]);

    const adminCommittees: AdminCommittee[] = (committees ?? []).map((c) => ({
      id: c.id,
      name: c.name,
      open: (c.portfolios ?? [])
        .filter((p) => (p.status ?? "open") === "open")
        .map((p) => p.name),
    }));
    const apps = (appsRes.data ?? []) as DelegateRowData[];
    count = apps.length;
    table =
      count === 0 ? null : (
        <DelegateTable apps={apps} committees={adminCommittees} eventSlug={event.slug} />
      );
  } else {
    let q = supabase
      .from("eb_applications")
      .select("id, full_name, email, grade, position, committee_preference, experience, motivation, answers, status, created_at")
      .eq("event_id", event.id)
      .order("created_at", { ascending: true })
      .limit(PAGE_LIMIT);
    if (status !== "all") q = q.eq("status", status);
    const { data } = await q;
    const apps = (data ?? []) as EbRowData[];
    count = apps.length;
    table = count === 0 ? null : <EbTable apps={apps} eventSlug={event.slug} />;
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 md:px-8 md:py-10">
      <PageHeader
        eyebrow={event.name}
        title="Allocations"
        description="Review applicants, update their status and allot portfolios."
        actions={
          <Link
            href={`/admin/events/${event.slug}/forms`}
            className="meta-mono text-ink/60 underline-offset-4 hover:text-primary hover:underline"
          >
            Manage forms
          </Link>
        }
      />

      <nav aria-label="Application type" className="mb-4 flex gap-6 border-b-hairline">
        {(
          [
            ["delegates", "Delegates"],
            ["eb", "Executive Board"],
          ] as const
        ).map(([v, label]) => (
          <Link
            key={v}
            href={href(v, "all")}
            aria-current={view === v ? "page" : undefined}
            className={`-mb-px border-b-2 pb-3 text-sm font-medium transition-colors duration-200 ${
              view === v ? "border-primary text-primary" : "border-transparent text-ink/60 hover:text-ink"
            }`}
          >
            {label}
          </Link>
        ))}
      </nav>

      <nav aria-label="Status filter" className="mb-6 flex flex-wrap gap-2">
        {statusFilters.map((s) => (
          <Link
            key={s}
            href={href(view, s)}
            aria-current={status === s ? "true" : undefined}
            className={`meta-mono border px-3 py-1.5 transition-colors duration-200 ${
              status === s
                ? "border-primary bg-primary text-on-primary"
                : "border-hairline bg-card text-ink/70 hover:border-primary"
            }`}
          >
            {s}
          </Link>
        ))}
      </nav>

      <AddApplication kind={view === "eb" ? "eb" : "delegate"} eventSlug={event.slug} />

      {table ?? (
        <div className="surface-card p-8 text-sm text-ink/70">No applications match this filter.</div>
      )}
      {count === PAGE_LIMIT && (
        <p className="mt-4 text-xs text-ink/60">
          Showing the first {PAGE_LIMIT} applications. Narrow with a status filter to see others.
        </p>
      )}
    </main>
  );
}
