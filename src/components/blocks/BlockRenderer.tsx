import { Suspense, type ReactNode } from "react";
import type { BlockConfig } from "@/types/database";
import { CommitteesDirectoryBlock } from "./CommitteesDirectoryBlock";
import { CustomHtmlBlock } from "./CustomHtmlBlock";
import { DocumentsGuidesBlock } from "./DocumentsGuidesBlock";
import { EbJudgesGridBlock } from "./EbJudgesGridBlock";
import { EditorialBriefBlock } from "./EditorialBriefBlock";
import { FaqAccordionBlock } from "./FaqAccordionBlock";
import { GalleryGridBlock } from "./GalleryGridBlock";
import { HeroBlock } from "./HeroBlock";
import { PortfolioMatrixBlock } from "./PortfolioMatrixBlock";
import { TimelineScheduleBlock } from "./TimelineScheduleBlock";
import type { BlockContext } from "./shared";

export type { BlockContext } from "./shared";

/** Data-backed blocks stream in behind a placeholder of roughly section height. */
function Streamed({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-48" aria-busy="true" />}>{children}</Suspense>
  );
}

function renderBlock(block: BlockConfig, context: BlockContext): ReactNode {
  switch (block.type) {
    case "hero_block":
      return <HeroBlock block={block} />;
    case "editorial_letter_or_brief":
      return <EditorialBriefBlock block={block} />;
    case "committees_or_benches_directory":
      return (
        <Streamed>
          <CommitteesDirectoryBlock block={block} context={context} />
        </Streamed>
      );
    case "eb_or_judges_grid":
      return <EbJudgesGridBlock block={block} />;
    case "portfolio_or_country_matrix":
      return (
        <Streamed>
          <PortfolioMatrixBlock block={block} context={context} />
        </Streamed>
      );
    case "timeline_or_schedule":
      return <TimelineScheduleBlock block={block} />;
    case "documents_and_guides":
      return (
        <Streamed>
          <DocumentsGuidesBlock block={block} context={context} />
        </Streamed>
      );
    case "faq_accordion":
      return <FaqAccordionBlock block={block} />;
    case "gallery_grid":
      return <GalleryGridBlock block={block} />;
    case "custom_html_css_block":
      return <CustomHtmlBlock block={block} />;
    default:
      // Unknown block types (e.g. from a newer editor) are skipped, not fatal.
      return null;
  }
}

interface BlockRendererProps {
  blocks: BlockConfig[] | null | undefined;
  context: BlockContext;
}

/** Renders an `event_pages.blocks` array in order, skipping hidden blocks. */
export function BlockRenderer({ blocks, context }: BlockRendererProps) {
  return (
    <>
      {(Array.isArray(blocks) ? blocks : [])
        .filter((block) => block.visible !== false)
        .map((block) => (
          <div key={block.id} data-block-id={block.id}>
            {renderBlock(block, context)}
          </div>
        ))}
    </>
  );
}
