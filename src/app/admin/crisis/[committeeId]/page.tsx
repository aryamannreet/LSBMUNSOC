import { Suspense } from "react";
import { PageHeader } from "@/components/admin/PageHeader";
import type { Metadata } from "next";
import { accessNotice } from "@/components/admin/Notice";
import { CrisisPublisher } from "@/components/chair/CrisisPublisher";
import { getCommitteeAccess } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";
import type { CrisisUpdate } from "@/types/database";

type Props = PageProps<"/admin/crisis/[committeeId]">;

export const metadata: Metadata = { title: "Crisis directorate", robots: { index: false } };

export default function CrisisPage({ params }: Props) {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" aria-busy="true" />}>
      <Crisis params={params} />
    </Suspense>
  );
}

async function Crisis({ params }: Pick<Props, "params">) {
  const { committeeId } = await params;
  const supabase = await createClient();

  const access = await getCommitteeAccess(supabase, committeeId, "crisis_director");
  const denied = accessNotice(access, "crisis directorate");
  if (denied || access.status !== "ok") return denied;

  const [{ data: committee }, { data: updates }] = await Promise.all([
    supabase.from("committee_portfolios").select("id, name").eq("id", committeeId).maybeSingle(),
    supabase
      .from("crisis_updates")
      .select("*")
      .eq("committee_id", committeeId)
      .order("published_at", { ascending: false })
      .limit(100),
  ]);
  if (!committee) return accessNotice({ status: "not_found" }, "crisis directorate");

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 md:px-8 md:py-10">
      <PageHeader eyebrow="Crisis directorate" title={committee.name} />
      <CrisisPublisher
        committeeId={committee.id}
        userId={access.userId}
        initial={(updates ?? []) as CrisisUpdate[]}
      />
    </main>
  );
}
