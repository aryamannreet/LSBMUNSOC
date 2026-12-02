import { Suspense } from "react";
import { notFound } from "next/navigation";
import { BlockRenderer } from "@/components/blocks/BlockRenderer";
import { ComingSoonState } from "@/components/ComingSoonState";
import { CrisisLiveFeed } from "@/components/CrisisLiveFeed";
import { PressFeed } from "@/components/PressFeed";
import { createClient } from "@/lib/supabase/server";
import { ThemeProvider } from "@/components/ThemeProvider";
import { getEvent, getEventCommittees, getEventPages, mergeTheme } from "@/lib/events";
import type { BlockConfig, CommitteePortfolio, CrisisUpdate, EventPage } from "@/types/database";

interface Props {
  eventSlug: string;
  /** `event_pages.slug` for event_home / custom pages. */
  pageSlug?: string;
  /** Set for committee routes; matches the page by `committee_id`. */
  committeeSlug?: string;
}

/**
 * Resolves an `event_pages` row for a route, merges its `theme_override` over
 * the event theme, and renders its blocks. Shared by the home, custom, and
 * committee routes.
 */
export async function EventPageView({ eventSlug, pageSlug, committeeSlug }: Props) {
  const event = await getEvent(eventSlug);
  if (!event) {
    return (
      <main className="flex-1">
        <ComingSoonState
          eyebrow="Conference"
          title="Conference details coming soon"
          message="Information for this conference has not been published yet. Please check back later."
        />
      </main>
    );
  }

  const [pages, committees] = await Promise.all([
    getEventPages(event.id),
    getEventCommittees(event.id),
  ]);

  let committee: CommitteePortfolio | null = null;
  let page: EventPage | null = null;
  if (committeeSlug) {
    const found = committees.find((c) => c.slug === committeeSlug);
    if (!found) notFound();
    committee = found;
    page = pages.find((p) => p.committee_id === found.id) ?? null;
  } else {
    page = pages.find((p) => p.slug === pageSlug && p.kind !== "committee") ?? null;
    if (!page) {
      return (
        <ThemeProvider theme={event.theme}>
          <main className="flex-1">
            <ComingSoonState
              eyebrow={event.name}
              title="Page details coming soon"
              message="This page has not been published yet. Please check back later."
              primaryHref={`/events/${event.slug}`}
              primaryLabel="Event overview"
            />
          </main>
        </ThemeProvider>
      );
    }
  }

  // A committee with no authored page still gets a sensible default.
  const blocks: BlockConfig[] =
    page?.blocks ??
    (committee
      ? [
          {
            id: `default-hero-${committee.id}`,
            type: "hero_block",
            props: {
              variant: "minimal-dossier",
              eyebrow: event.name,
              heading: committee.name,
              subheading: committee.agenda ?? committee.description ?? undefined,
              show_live_indicator: committee.live_status === "in_session",
            },
          },
          {
            id: `default-matrix-${committee.id}`,
            type: "portfolio_or_country_matrix",
            props: {
              heading: "Portfolios",
              committee_id: committee.id,
              show_allocation_status: true,
            },
          },
        ]
      : []);

  let crisisUpdates: CrisisUpdate[] = [];
  if (committee?.kind === "crisis") {
    const supabase = await createClient();
    const { data } = await supabase
      .from("crisis_updates")
      .select("*")
      .eq("committee_id", committee.id)
      .eq("is_public", true)
      .order("published_at", { ascending: false })
      .limit(50);
    crisisUpdates = (data ?? []) as CrisisUpdate[];
  }
  const showPress = Boolean(committee) || page?.kind === "event_home";

  return (
    <ThemeProvider theme={mergeTheme(event.theme, page?.theme_override)}>
      <main>
        {blocks.length > 0 ? (
          <BlockRenderer
            blocks={blocks}
            context={{
              eventId: event.id,
              eventSlug: event.slug,
              committeeId: committee?.id ?? null,
            }}
          />
        ) : (
          <ComingSoonState
            eyebrow={event.name}
            title={page?.title ?? "Details coming soon"}
            message="Content for this page is currently being prepared. Please check back later."
            primaryHref={`/events/${event.slug}`}
            primaryLabel="Event overview"
          />
        )}
        {committee?.kind === "crisis" && (
          <CrisisLiveFeed committeeId={committee.id} initial={crisisUpdates} />
        )}
        {showPress && (
          <Suspense fallback={null}>
            <PressFeed
              eventId={event.id}
              committeeId={committee?.id ?? null}
              heading={committee ? `${committee.name} press` : "Press feed"}
            />
          </Suspense>
        )}
      </main>
    </ThemeProvider>
  );
}
