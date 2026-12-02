import { SITE_NAME, absoluteUrl } from "@/lib/site";
import type { CommitteePortfolio, Event } from "@/types/database";

const ORGANIZER = {
  "@type": "Organization",
  name: SITE_NAME,
  url: absoluteUrl("/"),
};

const EVENT_STATUS = "https://schema.org/EventScheduled";

/** schema.org Event for a conference microsite. */
export function eventJsonLd(event: Event): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "Event",
    name: event.name,
    description: event.description ?? event.tagline ?? undefined,
    startDate: event.start_date ?? undefined,
    endDate: event.end_date ?? event.start_date ?? undefined,
    eventStatus: EVENT_STATUS,
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: event.venue
      ? { "@type": "Place", name: event.venue, address: event.venue }
      : { "@type": "Place", name: "Legacy School Bangalore", address: "Bengaluru, India" },
    image: event.cover_image_url ? [event.cover_image_url] : undefined,
    url: event.is_external && event.external_url ? event.external_url : absoluteUrl(`/events/${event.slug}`),
    organizer: ORGANIZER,
  };
}

/** A committee is modeled as a sub-event of its conference. */
export function committeeJsonLd(event: Event, committee: CommitteePortfolio): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "Event",
    name: `${committee.name} at ${event.name}`,
    description: committee.agenda ?? committee.description ?? undefined,
    startDate: event.start_date ?? undefined,
    endDate: event.end_date ?? event.start_date ?? undefined,
    eventStatus: EVENT_STATUS,
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: { "@type": "Place", name: event.venue ?? "Legacy School Bangalore" },
    url: absoluteUrl(`/events/${event.slug}/committees/${committee.slug}`),
    superEvent: { "@type": "Event", name: event.name, url: absoluteUrl(`/events/${event.slug}`) },
    organizer: ORGANIZER,
  };
}

export function organizationJsonLd(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "EducationalOrganization",
    name: SITE_NAME,
    url: absoluteUrl("/"),
    parentOrganization: { "@type": "School", name: "Legacy School Bangalore" },
    address: { "@type": "PostalAddress", addressLocality: "Bengaluru", addressCountry: "IN" },
  };
}
