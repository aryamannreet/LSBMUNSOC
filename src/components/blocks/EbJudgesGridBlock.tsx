import { PortraitFrame } from "@/components/motion/EditorialMotion";
import type { BlockLayout, EbOrJudgesGridBlock } from "@/types/database";
import { BlockSection, EmptyState, safeHref } from "./shared";

type Member = EbOrJudgesGridBlock["props"]["members"][number];

function gridClass(layout: BlockLayout): string {
  switch (layout) {
    case "1-col":
      return "grid grid-cols-1 gap-5";
    case "2-col-split":
      return "grid grid-cols-1 gap-5 sm:grid-cols-2";
    case "3-col-grid":
      return "grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3";
    case "asymmetric-broadsheet":
      return "grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:[&>*:first-child]:col-span-2";
  }
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
}

function MemberCard({ member, horizontal }: { member: Member; horizontal: boolean }) {
  const photo = safeHref(member.photo_url);
  return (
    <article
      className={`surface-card ${horizontal ? "sm:grid sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]" : ""}`}
    >
      <PortraitFrame>
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element -- editor-supplied remote URL
          <img src={photo} alt={member.name} loading="lazy" />
        ) : (
          <div
            role="img"
            aria-label={member.name}
            className="flex items-center justify-center font-serif text-5xl font-normal"
            style={{
              background: "color-mix(in srgb, var(--theme-primary) 8%, var(--theme-card))",
              color: "var(--theme-primary)",
            }}
          >
            {initials(member.name)}
          </div>
        )}
      </PortraitFrame>
      <div className="p-5">
        <h3 className="font-serif text-xl font-normal text-ink">{member.name}</h3>
        <p className="meta-mono mt-1" style={{ color: "var(--theme-primary)" }}>
          {member.role}
        </p>
        {member.bio && <p className="mt-3 text-sm leading-relaxed text-ink/75">{member.bio}</p>}
      </div>
    </article>
  );
}

export function EbJudgesGridBlock({ block }: { block: EbOrJudgesGridBlock }) {
  const p = block.props;
  const layout = block.style?.layout ?? "3-col-grid";

  return (
    <BlockSection layout={layout} style={block.style} heading={p.heading}>
      {p.members.length === 0 ? (
        <EmptyState>To be announced</EmptyState>
      ) : (
        <div className={gridClass(layout)}>
          {p.members.map((member, i) => (
            <MemberCard
              key={`${member.name}-${i}`}
              member={member}
              horizontal={layout === "1-col" || (layout === "asymmetric-broadsheet" && i === 0)}
            />
          ))}
        </div>
      )}
    </BlockSection>
  );
}
