import { Suspense } from "react";
import { PageHeader } from "@/components/admin/PageHeader";
import type { Metadata } from "next";
import { Notice } from "@/components/admin/Notice";
import {
  PressDesk,
  type DeskArticle,
  type DeskAssignment,
  type DeskCommittee,
} from "@/components/chair/PressDesk";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Press desk", robots: { index: false } };

export default function PressPage() {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" aria-busy="true" />}>
      <Press />
    </Suspense>
  );
}

async function Press() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) {
    return <Notice title="Sign in required" message="Sign in with a press desk account to continue." />;
  }

  // Scope comes from the user's own assignments, never from a URL parameter.
  const { data: rows } = await supabase
    .from("ipc_assignments")
    .select("id, event_id, committee_id, role, journalist_name")
    .eq("user_id", auth.user.id)
    .neq("status", "released");
  const assignments = (rows ?? []) as DeskAssignment[];
  if (assignments.length === 0) {
    return (
      <Notice
        title="No press assignment"
        message="You have not been assigned to a committee. Ask the International Press Corps head to assign you."
      />
    );
  }

  const eventIds = [...new Set(assignments.map((a) => a.event_id))];
  const { data: committeeRows } = await supabase
    .from("committee_portfolios")
    .select("id, event_id, name")
    .in("event_id", eventIds)
    .order("sort_order", { ascending: true });

  const committees = ((committeeRows ?? []) as DeskCommittee[]).filter((c) =>
    assignments.some((a) => a.event_id === c.event_id && (a.committee_id === null || a.committee_id === c.id)),
  );

  const { data: articleRows } = await supabase
    .from("press_articles")
    .select("id, event_id, committee_id, title, excerpt, body, author_name, cover_image_url, kind, status, slug")
    .in("committee_id", committees.map((c) => c.id))
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 md:px-8 md:py-10">
      <PageHeader eyebrow="International Press Corps" title="Press desk" />
      {committees.length === 0 ? (
        <Notice title="No committees" message="Your assignment does not cover any committee yet." />
      ) : (
        <PressDesk
          userId={auth.user.id}
          assignments={assignments}
          committees={committees}
          initialArticles={(articleRows ?? []) as DeskArticle[]}
        />
      )}
    </main>
  );
}
