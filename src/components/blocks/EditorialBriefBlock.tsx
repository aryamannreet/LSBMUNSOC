import type {
  BlockLayout,
  EditorialLetterOrBriefBlock,
} from "@/types/database";
import { renderMarkdown } from "./Markdown";
import { BlockSection, safeHref } from "./shared";

/** How the markdown body flows for each layout. */
function bodyClass(layout: BlockLayout): string {
  switch (layout) {
    case "1-col":
      return "max-w-2xl";
    case "2-col-split":
      return "max-w-2xl";
    case "3-col-grid":
      return "md:columns-2 md:gap-10 lg:columns-3";
    case "asymmetric-broadsheet":
      return "md:columns-2 md:gap-12 [&>p:first-child]:text-xl [&>p:first-child]:leading-relaxed [&>p:first-child]:text-ink";
  }
}

export function EditorialBriefBlock({ block }: { block: EditorialLetterOrBriefBlock }) {
  const p = block.props;
  const layout = block.style?.layout ?? "1-col";
  const signature = safeHref(p.signature_url);
  const isBrief = p.variant === "brief";

  const body = (
    <div
      className={`text-[17px] leading-[1.75] text-ink/85 ${bodyClass(layout)} ${
        isBrief ? "surface-card p-6 md:p-10" : ""
      }`}
    >
      {renderMarkdown(p.body_markdown)}
    </div>
  );

  const hasAuthor = Boolean(p.author_name || p.author_title || signature);

  return (
    <BlockSection
      layout={layout}
      style={block.style}
      eyebrow={isBrief ? "Briefing" : "Letter"}
      heading={p.heading}
    >
      {body}
      {hasAuthor && (
        <footer className="mt-10 max-w-2xl">
          <div
            aria-hidden="true"
            className="mb-6 h-0.5 w-12"
            style={{ background: "var(--theme-accent)" }}
          />
          {signature && (
            // eslint-disable-next-line @next/next/no-img-element -- editor-supplied remote URL
            <img src={signature} alt={p.author_name ? `Signature of ${p.author_name}` : "Signature"} className="mb-3 h-14 w-auto" />
          )}
          {p.author_name && (
            <p className="font-serif text-xl font-normal text-ink">{p.author_name}</p>
          )}
          {p.author_title && <p className="meta-mono mt-1 text-ink/60">{p.author_title}</p>}
        </footer>
      )}
    </BlockSection>
  );
}
