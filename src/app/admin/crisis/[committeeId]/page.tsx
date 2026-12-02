import { Suspense } from "react";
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
    <main className="mx-auto w-full max-w-3xl px-4 py-10">
      <p className="meta-mono text-ink/60">Crisis directorate</p>
      <h1 className="mt-2 font-serif text-4xl font-bold text-primary">{committee.name}</h1>
      <div className="accent-rule my-5 w-16" />
      <CrisisPublisher
        committeeId={committee.id}
        userId={access.userId}
        initial={(updates ?? []) as CrisisUpdate[]}
      />
    </main>
  );
}
