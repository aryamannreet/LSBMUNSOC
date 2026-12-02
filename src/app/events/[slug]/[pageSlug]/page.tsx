import { Suspense } from "react";
import { EventPageView } from "@/components/events/EventPageView";

type Props = PageProps<"/events/[slug]/[pageSlug]">;

/** Custom event pages linked from the sub-navigation (e.g. /events/x/faq). */
export default function CustomEventPage({ params }: Props) {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" aria-busy="true" />}>
      <Custom params={params} />
    </Suspense>
  );
}

async function Custom({ params }: Pick<Props, "params">) {
  const { slug, pageSlug } = await params;
  return <EventPageView eventSlug={slug} pageSlug={pageSlug} />;
}
