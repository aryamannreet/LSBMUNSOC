import { createClient } from "@/lib/supabase/server";
import { Navbar, type NavModule } from "./Navbar";

/**
 * Queries published events, pages, secretariat tiers, and resources from Supabase
 * to auto-populate the Navbar sublinks under the fixed 4-column headings.
 */
export async function NavbarServer() {
  const supabase = await createClient();

  const [eventsRes, pagesRes, secretariatRes, resourcesRes] = await Promise.all([
    supabase
      .from("events")
      .select("id, slug, name, status, is_external, external_url, registration_open, start_date")
      .neq("status", "draft")
      .order("start_date", { ascending: false }),
    supabase
      .from("event_pages")
      .select("id, event_id, slug, title, kind, sort_order")
      .eq("is_published", true)
      .order("sort_order", { ascending: true }),
    supabase.from("secretariat").select("tier").eq("is_published", true),
    supabase.from("resources").select("category").eq("is_public", true),
  ]);

  const events = eventsRes.data ?? [];
  const pages = pagesRes.data ?? [];
  const secRows = secretariatRes.data ?? [];
  const resRows = resourcesRes.data ?? [];

  const publishedHomeEventIds = new Set(
    pages.filter((p) => p.kind === "event_home").map((p) => p.event_id),
  );

  const activeEvents = events.filter((e) => e.status !== "archived");
  const primaryEvent =
    activeEvents.find((e) => e.status === "live" && (e.is_external || publishedHomeEventIds.has(e.id))) ??
    activeEvents.find((e) => e.is_external || publishedHomeEventIds.has(e.id)) ??
    activeEvents[0];
  const openRegEvent = activeEvents.find((e) => e.registration_open && !e.is_external);

  const conferenceSublinks: { label: string; href: string }[] = [
    { label: "all sessions", href: "/conferences" },
  ];
  if (primaryEvent) {
    const href =
      primaryEvent.is_external && primaryEvent.external_url
        ? primaryEvent.external_url
        : `/events/${primaryEvent.slug}`;
    conferenceSublinks.push({ label: primaryEvent.name.toLowerCase(), href });
  }
  if (openRegEvent) {
    conferenceSublinks.push({ label: "registration", href: `/events/${openRegEvent.slug}/register` });
  } else if (activeEvents.length > 1) {
    const second = activeEvents.find((e) => e.id !== primaryEvent?.id);
    if (second) {
      const href = second.is_external && second.external_url ? second.external_url : `/events/${second.slug}`;
      conferenceSublinks.push({ label: second.name.toLowerCase(), href });
    }
  }

  const hasGuides = resRows.some((r) => r.category === "background_guide" || r.category === "handbook");
  const hasRules = resRows.some((r) => r.category === "rules_of_procedure" || r.category === "moot_memorial_guide");
  const resourceSublinks: { label: string; href: string }[] = [
    { label: "all resources", href: "/resources" },
  ];
  if (hasGuides) resourceSublinks.push({ label: "delegate guides", href: "/resources" });
  if (hasRules) resourceSublinks.push({ label: "rules & briefs", href: "/resources" });

  const hasExec = secRows.some((r) => (r.tier ?? "executive") === "executive");
  const hasHead = secRows.some((r) => r.tier === "head");
  const secretariatSublinks: { label: string; href: string }[] = [
    { label: "executive board", href: hasExec ? "/secretariat#tier-executive" : "/secretariat" },
  ];
  if (hasHead) secretariatSublinks.push({ label: "heads & directors", href: "/secretariat#tier-head" });
  if (openRegEvent) {
    secretariatSublinks.push({ label: "eb applications", href: `/events/${openRegEvent.slug}/eb-apply` });
  }

  const modules: NavModule[] = [
    {
      id: "conferences",
      label: "conferences",
      href: "/conferences",
      sublinks: conferenceSublinks.slice(0, 3),
      icon: "conferences",
    },
    {
      id: "resources",
      label: "resources",
      href: "/resources",
      sublinks: resourceSublinks.slice(0, 3),
      icon: "resources",
    },
    {
      id: "secretariat",
      label: "secretariat",
      href: "/secretariat",
      sublinks: secretariatSublinks.slice(0, 3),
      icon: "secretariat",
    },
    {
      id: "contact",
      label: "contact",
      href: "/contact",
      sublinks: [
        { label: "inquiries", href: "/contact" },
        { label: "home", href: "/" },
      ],
      icon: "contact",
    },
  ];

  const registerHref = openRegEvent ? `/events/${openRegEvent.slug}/register` : "/conferences";

  return <Navbar modules={modules} registerHref={registerHref} />;
}
