import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type {
  CommitteePortfolio,
  Event,
  EventPage,
  ThemeTokens,
} from "@/types/database";

/**
 * Request-scoped fetchers. `cache` dedupes calls between the layout and pages
 * rendering the same event within one request.
 */

export const getEvent = cache(async (slug: string): Promise<Event | null> => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("events")
    .select("*")
    .eq("slug", slug)
    .neq("status", "draft")
    .maybeSingle();
  return (data as Event | null) ?? null;
});

/** Published pages for an event, in editor-defined order. */
export const getEventPages = cache(async (eventId: string): Promise<EventPage[]> => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("event_pages")
    .select("*")
    .eq("event_id", eventId)
    .eq("is_published", true)
    .order("sort_order", { ascending: true });
  return (data ?? []) as EventPage[];
});

export const getEventCommittees = cache(
  async (eventId: string): Promise<CommitteePortfolio[]> => {
    const supabase = await createClient();
    const { data } = await supabase
      .from("committee_portfolios")
      .select("*")
      .eq("event_id", eventId)
      .order("sort_order", { ascending: true });
    return (data ?? []) as CommitteePortfolio[];
  },
);

/**
 * Page theme override layered over the event theme. Null/undefined override
 * values are ignored so a partially filled JSON object never blanks a token.
 */
export function mergeTheme(
  base: Partial<ThemeTokens> | null | undefined,
  override: Partial<ThemeTokens> | null | undefined,
): Partial<ThemeTokens> {
  const merged: Partial<ThemeTokens> = { ...(base ?? {}) };
  for (const [key, value] of Object.entries(override ?? {})) {
    if (value !== null && value !== undefined && value !== "") {
      (merged as Record<string, unknown>)[key] = value;
    }
  }
  return merged;
}
