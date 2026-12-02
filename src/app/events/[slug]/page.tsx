import { Suspense } from "react";
import type { Metadata } from "next";
import { EventPageView } from "@/components/events/EventPageView";
import { JsonLd } from "@/components/seo/JsonLd";
import { getEvent } from "@/lib/events";
import { eventJsonLd } from "@/lib/seo";

export async function generateMetadata({
  params,
}: PageProps<"/events/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const event = await getEvent(slug);
  if (!event) return {};
  const title = `${event.name} | Legacy MUN Society`;
  const description = event.tagline ?? event.description ?? undefined;
  const url = `/events/${event.slug}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type: "website", title, description, url },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default function EventHomePage({ params }: PageProps<"/events/[slug]">) {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" aria-busy="true" />}>
      <Home params={params} />
    </Suspense>
  );
}

async function Home({ params }: Pick<PageProps<"/events/[slug]">, "params">) {
  const { slug } = await params;
  const event = await getEvent(slug);
  return (
    <>
      {event && <JsonLd data={eventJsonLd(event)} />}
      <EventPageView eventSlug={slug} pageSlug="home" />
    </>
  );
}
