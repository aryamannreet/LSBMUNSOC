import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { PageHero } from "@/components/hub/PageHero";
import { ResourceRepository, type RepoResource } from "./ResourceRepository";
import type { Resource } from "@/types/database";

export const metadata = {
  title: "Resources | Legacy MUN Society",
  description: "Rules of procedure, memorial guides, position paper samples and background guides.",
};

const CODE_PREFIX: Record<Resource["category"], string> = {
  rules_of_procedure: "ROP",
  moot_memorial_guide: "MMG",
  position_paper: "PPR",
  background_guide: "BGD",
  handbook: "HBK",
  form: "FRM",
  other: "DOC",
};

async function ResourceList() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("resources")
    .select("*")
    .eq("is_public", true)
    .order("sort_order", { ascending: true });

  const resources: RepoResource[] = ((data ?? []) as Resource[]).map((r) => ({
    id: r.id,
    title: r.title,
    description: r.description,
    category: r.category,
    file_url: r.file_url,
    updated_at: r.updated_at,
    doc_code: r.doc_code ?? `${CODE_PREFIX[r.category]}-${r.id.slice(-4).toUpperCase()}`,
  }));

  return <ResourceRepository resources={resources} />;
}

export default function ResourcesPage() {
  return (
    <main className="flex-1 bg-[#092C52] text-[#E8F1FA]">
      <PageHero
        eyebrow="Repository"
        title="Delegate Resources"
        description="Procedure, guides and sample papers. Search by title or document code, or filter by category."
      />
      <section className="w-full border-t border-[#255A91] bg-[#072240] px-5 py-12 sm:px-8 lg:px-14 lg:py-16">
        <div className="mx-auto w-full max-w-[1680px]">
          <Suspense fallback={<div className="min-h-[40vh]" aria-busy="true" />}>
            <ResourceList />
          </Suspense>
        </div>
      </section>
    </main>
  );
}
