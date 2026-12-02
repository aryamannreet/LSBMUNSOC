import { Suspense } from "react";
import type { Metadata } from "next";
import { accessNotice } from "@/components/admin/Notice";
import { ChairConsole } from "@/components/chair/ChairConsole";
import { getCommitteeAccess } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";
import type { ChairingSession } from "@/types/database";

type Props = PageProps<"/admin/chair/[committeeId]">;

export const metadata: Metadata = { title: "Chair console", robots: { index: false } };

export default function ChairPage({ params }: Props) {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" aria-busy="true" />}>
      <Chair params={params} />
    </Suspense>
  );
}

async function Chair({ params }: Pick<Props, "params">) {
  const { committeeId } = await params;
  const supabase = await createClient();

  const access = await getCommitteeAccess(supabase, committeeId, "chair");
  const denied = accessNotice(access, "chair console");
  if (denied || access.status !== "ok") return denied;

  const { data: committee } = await supabase
    .from("committee_portfolios")
    .select("id, name, abbreviation, agenda, portfolios")
    .eq("id", committeeId)
    .maybeSingle();
  if (!committee) return accessNotice({ status: "not_found" }, "chair console");

  // Resume the latest session that is not closed, else the most recent one.
  const { data: sessions } = await supabase
    .from("chairing_sessions")
    .select("*")
    .eq("committee_id", committeeId)
    .order("session_number", { ascending: false })
    .limit(10);
  const rows = (sessions ?? []) as ChairingSession[];
  const initialSession = rows.find((s) => s.status !== "closed") ?? rows[0] ?? null;

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-10">
      <p className="meta-mono text-ink/60">Chair console</p>
      <h1 className="mt-2 font-serif text-4xl font-bold text-primary">{committee.name}</h1>
      <div className="accent-rule my-5 w-16" />
      <ChairConsole
        key={initialSession?.id ?? "none"}
        committee={{
          id: committee.id,
          name: committee.name,
          abbreviation: committee.abbreviation,
          agenda: committee.agenda,
          portfolios: Array.isArray(committee.portfolios) ? committee.portfolios : [],
        }}
        initialSession={initialSession}
        userId={access.userId}
      />
    </main>
  );
}
