import { Download } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import type {
  DocumentsAndGuidesBlock,
  Resource,
  ResourceCategory,
} from "@/types/database";
import { BlockSection, EmptyState, itemGridClass, safeHref, type BlockContext } from "./shared";

const CATEGORY_LABEL: Record<ResourceCategory, string> = {
  background_guide: "Background Guide",
  rules_of_procedure: "Rules of Procedure",
  handbook: "Handbook",
  form: "Form",
  moot_memorial_guide: "Moot Compromis & Memorial Guide",
  position_paper: "Position Paper",
  other: "Document",
};

async function loadResources(
  block: DocumentsAndGuidesBlock,
  context: BlockContext,
): Promise<Resource[]> {
  const p = block.props;
  const supabase = await createClient();
  let query = supabase.from("resources").select("*").eq("is_public", true);

  if (p.resource_ids?.length) {
    query = query.in("id", p.resource_ids);
  } else {
    query = query.eq("event_id", context.eventId);
    if (p.category) query = query.eq("category", p.category);
    // Committee pages show event-wide documents plus that committee's own.
    if (context.committeeId) {
      query = query.or(`committee_id.is.null,committee_id.eq.${context.committeeId}`);
    }
  }

  const { data } = await query.order("sort_order", { ascending: true });
  const rows = (data ?? []) as Resource[];

  // Explicit ids keep the editor's chosen order.
  if (p.resource_ids?.length) {
    const order = new Map(p.resource_ids.map((id, i) => [id, i]));
    rows.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
  }
  return rows;
}

export async function DocumentsGuidesBlock({
  block,
  context,
}: {
  block: DocumentsAndGuidesBlock;
  context: BlockContext;
}) {
  const layout = block.style?.layout ?? "1-col";
  const resources = (await loadResources(block, context)).flatMap((r) => {
    const href = safeHref(r.file_url);
    return href ? [{ ...r, href }] : [];
  });

  return (
    <BlockSection layout={layout} style={block.style} heading={block.props.heading}>
      {resources.length === 0 ? (
        <EmptyState>Documents will be published soon</EmptyState>
      ) : (
        <ul className={itemGridClass(layout)}>
          {resources.map((r) => (
            <li key={r.id}>
              <a
                href={r.href}
                download
                target="_blank"
                rel="noopener noreferrer"
                className="surface-card group flex h-full items-start justify-between gap-6 p-5 transition-colors duration-200 hover:border-[var(--theme-primary)]"
              >
                <div>
                  <p className="meta-mono text-ink/60">
                    {r.doc_code ? `${r.doc_code} · ` : ""}
                    {CATEGORY_LABEL[r.category]}
                  </p>
                  <h3 className="mt-2 font-serif text-xl font-normal leading-snug text-primary underline decoration-transparent decoration-2 underline-offset-4 transition-colors duration-200 group-hover:decoration-[var(--theme-accent)]">
                    {r.title}
                  </h3>
                  {r.description && (
                    <p className="mt-2 text-sm leading-relaxed text-ink/75">{r.description}</p>
                  )}
                </div>
                <span className="meta-mono mt-1 inline-flex shrink-0 items-center gap-2 text-ink">
                  <Download size={14} aria-hidden="true" />
                  <span className="sr-only md:not-sr-only">Download</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </BlockSection>
  );
}
