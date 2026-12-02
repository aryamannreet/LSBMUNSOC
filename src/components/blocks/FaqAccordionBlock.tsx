import type { BlockLayout, FaqAccordionBlock as FaqAccordionConfig } from "@/types/database";
import { FaqAccordion } from "./FaqAccordion";
import { renderMarkdown } from "./Markdown";
import { BlockSection, EmptyState } from "./shared";

function columnsFor(layout: BlockLayout): string {
  switch (layout) {
    case "3-col-grid":
      return "md:columns-2 md:gap-x-12 lg:columns-3";
    case "asymmetric-broadsheet":
      return "md:columns-2 md:gap-x-12";
    default:
      return "";
  }
}

export function FaqAccordionBlock({ block }: { block: FaqAccordionConfig }) {
  const p = block.props;
  const layout = block.style?.layout ?? "1-col";
  const items = p.items.map((item) => ({
    question: item.question,
    answer: renderMarkdown(item.answer),
  }));

  return (
    <BlockSection layout={layout} style={block.style} heading={p.heading}>
      {items.length === 0 ? (
        <EmptyState>No questions yet</EmptyState>
      ) : (
        <FaqAccordion items={items} columnsClass={columnsFor(layout)} />
      )}
    </BlockSection>
  );
}
