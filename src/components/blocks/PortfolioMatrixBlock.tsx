import { getEventCommittees } from "@/lib/events";
import type { PortfolioOrCountryMatrixBlock } from "@/types/database";
import { PortfolioMatrixTable, type MatrixCommittee } from "./PortfolioMatrixTable";
import { BlockSection, type BlockContext } from "./shared";

export async function PortfolioMatrixBlock({
  block,
  context,
}: {
  block: PortfolioOrCountryMatrixBlock;
  context: BlockContext;
}) {
  const p = block.props;
  const layout = block.style?.layout ?? "1-col";
  // On a committee page, an unscoped matrix defaults to that committee.
  const committeeId = p.committee_id ?? context.committeeId ?? null;

  const initial: MatrixCommittee[] = (await getEventCommittees(context.eventId))
    .filter((c) => !committeeId || c.id === committeeId)
    .map((c) => ({
      id: c.id,
      name: c.name,
      abbreviation: c.abbreviation,
      sort_order: c.sort_order,
      portfolios: Array.isArray(c.portfolios) ? c.portfolios : [],
    }));

  return (
    <BlockSection layout={layout} style={block.style} heading={p.heading}>
      <PortfolioMatrixTable
        eventId={context.eventId}
        committeeId={committeeId}
        showStatus={p.show_allocation_status}
        initial={initial}
      />
    </BlockSection>
  );
}
