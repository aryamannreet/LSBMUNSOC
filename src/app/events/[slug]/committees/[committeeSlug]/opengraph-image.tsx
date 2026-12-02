import {
  OG_CONTENT_TYPE,
  OG_SIZE,
  loadPublicCommittee,
  loadPublicEvent,
  renderOgCard,
} from "@/lib/og";

export const alt = "Legacy MUN Society committee";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string; committeeSlug: string }>;
}) {
  const { slug, committeeSlug } = await params;
  const event = await loadPublicEvent(slug);
  const committee = event ? await loadPublicCommittee(event.id, committeeSlug) : null;
  if (!event || !committee) return renderOgCard({ eyebrow: "Committee", title: "Legacy MUN Society" });

  return renderOgCard({
    eyebrow: `${event.name} · ${committee.kind === "bench" ? "Bench" : "Committee"}`,
    title: committee.name,
    subtitle: committee.agenda ?? committee.description,
    footer: committee.abbreviation,
    theme: event.theme,
  });
}
