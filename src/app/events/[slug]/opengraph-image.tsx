import { formatDateRange } from "@/lib/format";
import { OG_CONTENT_TYPE, OG_SIZE, loadPublicEvent, renderOgCard } from "@/lib/og";

export const alt = "Legacy MUN Society conference";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const event = await loadPublicEvent(slug);
  if (!event) return renderOgCard({ eyebrow: "Conference", title: "Legacy MUN Society" });

  return renderOgCard({
    eyebrow: event.venue ? `Conference · ${event.venue}` : "Conference",
    title: event.name,
    subtitle: event.tagline ?? event.description,
    footer: formatDateRange(event.start_date, event.end_date),
    theme: event.theme,
  });
}
