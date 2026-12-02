import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ApplyShell, ClosedBanner } from "@/components/events/apply/ApplyShell";
import { EbForm } from "@/components/events/apply/EbForm";
import { getEvent, getEventCommittees } from "@/lib/events";

type Props = PageProps<"/events/[slug]/eb-apply">;

export const metadata: Metadata = { title: "Executive Board application" };

export default function EbApplyPage({ params }: Props) {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" aria-busy="true" />}>
      <EbApply params={params} />
    </Suspense>
  );
}

async function EbApply({ params }: Pick<Props, "params">) {
  const { slug } = await params;
  const event = await getEvent(slug);
  if (!event) notFound();

  const base = `/events/${event.slug}`;

  if (!event.enable_eb_apps) {
    return (
      <ApplyShell
        eyebrow={event.name}
        title="Executive Board application"
        intro="Applications for chairs and other Executive Board positions."
      >
        <ClosedBanner
          title="Applications are closed"
          message="This event is not accepting Executive Board applications right now. Check the event page for updates."
          backHref={base}
        />
      </ApplyShell>
    );
  }

  const committees = await getEventCommittees(event.id);

  return (
    <ApplyShell
      eyebrow={event.name}
      title="Executive Board application"
      intro="Complete the steps below. The Secretariat will review applications and respond by email."
    >
      <EbForm eventSlug={event.slug} committeeNames={committees.map((c) => c.name)} />
    </ApplyShell>
  );
}
