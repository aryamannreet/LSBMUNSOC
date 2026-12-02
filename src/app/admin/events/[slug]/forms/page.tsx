import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FormsManager } from "@/components/admin/FormsManager";
import { Notice } from "@/components/admin/Notice";
import { PageHeader } from "@/components/admin/PageHeader";
import { canManageEvent } from "@/lib/admin";
import { formPath } from "@/lib/forms";
import { createClient } from "@/lib/supabase/server";
import type { ApplicationForm } from "@/types/database";

type Props = PageProps<"/admin/events/[slug]/forms">;

export const metadata: Metadata = { title: "Application forms", robots: { index: false } };

export default function FormsPage({ params }: Props) {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" aria-busy="true" />}>
      <Forms params={params} />
    </Suspense>
  );
}

async function Forms({ params }: Pick<Props, "params">) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: event } = await supabase.from("events").select("id, slug, name").eq("slug", slug).maybeSingle();
  if (!event) notFound();

  const access = await canManageEvent(supabase, event.id);
  if (!access.signedIn) {
    return <Notice title="Sign in required" message="Sign in with an event editor account to manage forms." />;
  }
  if (!access.allowed) {
    return <Notice title="Access restricted" message="Your account cannot manage forms for this event." />;
  }

  const { data } = await supabase
    .from("application_forms")
    .select("*")
    .eq("event_id", event.id)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });
  const forms = (data ?? []) as ApplicationForm[];

  // Submission counts per form, so deleting one shows what stays behind.
  const counts: Record<string, number> = {};
  const [delegates, ebs] = await Promise.all([
    supabase.from("delegate_applications").select("form_id").eq("event_id", event.id).not("form_id", "is", null),
    supabase.from("eb_applications").select("form_id").eq("event_id", event.id).not("form_id", "is", null),
  ]);
  for (const r of [...(delegates.data ?? []), ...(ebs.data ?? [])]) {
    if (r.form_id) counts[r.form_id] = (counts[r.form_id] ?? 0) + 1;
  }

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8 md:px-8 md:py-10">
      <PageHeader
        eyebrow={event.name}
        title="Application forms"
        description="Create and remove the delegate registration and Executive Board forms for this event."
        actions={
          <Link
            href={`/admin/events/${event.slug}/allocations`}
            className="meta-mono text-ink/60 underline-offset-4 hover:text-primary hover:underline"
          >
            Review applications
          </Link>
        }
      />
      <FormsManager
        eventSlug={event.slug}
        forms={forms.map((f) => ({
          id: f.id,
          kind: f.kind,
          title: f.title,
          path: formPath(event.slug, f),
          isOpen: f.is_open,
          questionCount: f.fields.length,
          submissions: counts[f.id] ?? 0,
        }))}
      />
    </main>
  );
}
