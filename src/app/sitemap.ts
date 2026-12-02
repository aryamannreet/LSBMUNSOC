import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/site";
import { createPublicClient } from "@/lib/supabase/public";

const STATIC_ROUTES = ["/", "/conferences", "/resources", "/secretariat", "/contact"];

/**
 * Public routes only. Reads run as the anonymous role, so RLS already hides
 * draft events and unpublished pages; `/admin` is never listed.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = STATIC_ROUTES.map((path) => ({
    url: absoluteUrl(path),
    changeFrequency: path === "/" ? "weekly" : "monthly",
    priority: path === "/" ? 1 : 0.7,
  }));

  try {
    const supabase = createPublicClient();
    const { data: events } = await supabase
      .from("events")
      .select("id, slug, updated_at, is_external")
      .neq("status", "draft");
    const internal = (events ?? []).filter((e) => !e.is_external);
    if (internal.length === 0) return entries;

    const ids = internal.map((e) => e.id);
    const [pagesRes, committeesRes] = await Promise.all([
      supabase
        .from("event_pages")
        .select("event_id, slug, kind, updated_at")
        .in("event_id", ids)
        .eq("is_published", true)
        .neq("kind", "committee"),
      supabase.from("committee_portfolios").select("event_id, slug, updated_at").in("event_id", ids),
    ]);

    for (const event of internal) {
      entries.push({
        url: absoluteUrl(`/events/${event.slug}`),
        lastModified: event.updated_at,
        changeFrequency: "weekly",
        priority: 0.9,
      });
      for (const page of pagesRes.data ?? []) {
        if (page.event_id !== event.id || page.slug === "home") continue;
        entries.push({
          url: absoluteUrl(`/events/${event.slug}/${page.slug}`),
          lastModified: page.updated_at,
          changeFrequency: "monthly",
          priority: 0.6,
        });
      }
      for (const committee of committeesRes.data ?? []) {
        if (committee.event_id !== event.id) continue;
        entries.push({
          url: absoluteUrl(`/events/${event.slug}/committees/${committee.slug}`),
          lastModified: committee.updated_at,
          changeFrequency: "weekly",
          priority: 0.7,
        });
      }
    }
  } catch {
    // Database unreachable: still serve the static routes.
  }

  return entries;
}
