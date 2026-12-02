import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import MaskedHeading from "@/components/motion/EditorialMotion";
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
    <main className="mx-auto w-full max-w-7xl flex-1 px-5 py-14 md:px-8 md:py-20">
      <p className="meta-mono mb-4 text-ink/60">Repository</p>
      <MaskedHeading
        as="h1"
        lines={["Delegate Resources"]}
        className="font-serif text-5xl font-bold text-primary md:text-6xl"
      />
      <p className="mt-6 max-w-2xl text-lg leading-relaxed text-ink/80">
        Procedure, guides and sample papers. Search by title or document code, or filter by
        category.
      </p>
      <Suspense fallback={<div className="mt-12 min-h-[40vh]" aria-busy="true" />}>
        <ResourceList />
      </Suspense>
    </main>
  );
}
