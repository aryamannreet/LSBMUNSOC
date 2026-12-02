import { Suspense } from "react";
import type { Metadata } from "next";
import { EventPageView } from "@/components/events/EventPageView";
import { JsonLd } from "@/components/seo/JsonLd";
import { getEvent, getEventCommittees } from "@/lib/events";
import { committeeJsonLd } from "@/lib/seo";

type Props = PageProps<"/events/[slug]/committees/[committeeSlug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, committeeSlug } = await params;
  const event = await getEvent(slug);
  if (!event) return {};
  const committee = (await getEventCommittees(event.id)).find((c) => c.slug === committeeSlug);
  if (!committee) return {};
  const title = `${committee.name} | ${event.name}`;
  const description = committee.agenda ?? committee.description ?? event.tagline ?? undefined;
  const url = `/events/${event.slug}/committees/${committee.slug}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type: "website", title, description, url },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default function CommitteePage({ params }: Props) {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" aria-busy="true" />}>
      <Committee params={params} />
    </Suspense>
  );
}

async function Committee({ params }: Pick<Props, "params">) {
  const { slug, committeeSlug } = await params;
  const event = await getEvent(slug);
  const committee = event
    ? (await getEventCommittees(event.id)).find((c) => c.slug === committeeSlug)
    : undefined;
  return (
    <>
      {event && committee && <JsonLd data={committeeJsonLd(event, committee)} />}
      <EventPageView eventSlug={slug} committeeSlug={committeeSlug} />
    </>
  );
}
