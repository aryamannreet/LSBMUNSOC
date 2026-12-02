import { Suspense } from "react";
import type { Metadata } from "next";
import { JsonLd } from "@/components/seo/JsonLd";
import { eventJsonLd } from "@/lib/seo";
import { createClient } from "@/lib/supabase/server";
import { PageHero } from "@/components/hub/PageHero";
import { ConferenceDirectory, type DirectoryEvent } from "./ConferenceDirectory";
import type { Event } from "@/types/database";

const DESCRIPTION = "Conferences hosted by the Legacy MUN Society and delegation trips we attend.";

export const metadata: Metadata = {
  title: "Conferences | Legacy MUN Society",
  description: DESCRIPTION,
  alternates: { canonical: "/conferences" },
  openGraph: { title: "Conferences | Legacy MUN Society", description: DESCRIPTION, url: "/conferences" },
};

async function ConferenceList() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("events")
    .select("*")
    .neq("status", "draft")
    .order("start_date", { ascending: false });

  const today = new Date().toISOString().slice(0, 10);
  const events: DirectoryEvent[] = ((data ?? []) as Event[]).map((e) => ({
    id: e.id,
    slug: e.slug,
    name: e.name,
    type: e.type,
    tagline: e.tagline,
    description: e.description,
    start_date: e.start_date,
    end_date: e.end_date,
    venue: e.venue,
    registration_open: e.registration_open,
    is_external: e.is_external ?? false,
    external_url: e.external_url ?? null,
    archived: e.status === "archived" || (e.end_date !== null && e.end_date < today),
  }));

  return (
    <>
      <JsonLd data={((data ?? []) as Event[]).map((e) => eventJsonLd(e))} />
      <ConferenceDirectory events={events} />
    </>
  );
}

export default function ConferencesPage() {
  return (
    <main className="flex-1 bg-[#092C52] text-[#E8F1FA]">
      <PageHero
        eyebrow="Directory"
        title="Conferences"
        description="Conferences we host at Legacy School Bangalore, and delegation trips to events run by other institutions."
      />
      <section className="w-full border-t border-[#255A91] bg-[#072240] px-5 py-12 sm:px-8 lg:px-14 lg:py-16">
        <div className="mx-auto w-full max-w-[1680px]">
          <Suspense fallback={<div className="min-h-[40vh]" aria-busy="true" />}>
            <ConferenceList />
          </Suspense>
        </div>
      </section>
    </main>
  );
}
