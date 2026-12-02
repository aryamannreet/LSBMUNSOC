import { getEventCommittees } from "@/lib/events";
import type { CommitteesOrBenchesDirectoryBlock } from "@/types/database";
import { CommitteesDirectory, type DirectoryCommittee } from "./CommitteesDirectory";
import { BlockSection, EmptyState, itemGridClass, type BlockContext } from "./shared";

export async function CommitteesDirectoryBlock({
  block,
  context,
}: {
  block: CommitteesOrBenchesDirectoryBlock;
  context: BlockContext;
}) {
  const p = block.props;
  const layout = block.style?.layout ?? "3-col-grid";
  const benches = p.source === "benches";

  const rows = (await getEventCommittees(context.eventId))
    .filter((c) => (benches ? c.kind === "bench" : c.kind !== "bench"))
    .filter((c) => !p.committee_slugs?.length || p.committee_slugs.includes(c.slug));

  // Only the fields the card needs reach the client bundle.
  const committees: DirectoryCommittee[] = rows.map((c) => ({
    id: c.id,
    href: `/events/${context.eventSlug}/committees/${c.slug}`,
    name: c.name,
    abbreviation: c.abbreviation,
    kind: c.kind,
    agenda: c.agenda,
    live_status: c.live_status,
  }));

  const noun = benches ? "benches" : "committees";
  const containerClass = p.layout === "list" ? "grid grid-cols-1 gap-3" : itemGridClass(layout);

  return (
    <BlockSection layout={layout} style={block.style} heading={p.heading}>
      {committees.length === 0 ? (
        <EmptyState>To be announced</EmptyState>
      ) : (
        <CommitteesDirectory
          committees={committees}
          containerClass={containerClass}
          showAgenda={p.show_agenda ?? true}
          noun={noun}
        />
      )}
    </BlockSection>
  );
}
