import { Suspense, type ReactNode } from "react";
import { notFound, redirect } from "next/navigation";
import { ThemeProvider } from "@/components/ThemeProvider";
import { EventSubNav, type SubNavLink } from "@/components/events/EventSubNav";
import { getEvent, getEventCommittees, getEventPages } from "@/lib/events";

/**
 * `params` is passed down as a promise and awaited inside <Suspense> so the
 * static shell can prerender (Cache Components).
 */
export default function EventLayout({ children, params }: LayoutProps<"/events/[slug]">) {
  return (
    <Suspense fallback={<div className="min-h-screen" aria-busy="true" />}>
      <EventShell params={params}>{children}</EventShell>
    </Suspense>
  );
}

async function EventShell({
  params,
  children,
}: {
  params: LayoutProps<"/events/[slug]">["params"];
  children: ReactNode;
}) {
  const { slug } = await params;
  const event = await getEvent(slug);
  if (!event) notFound();

  // Externally hosted trips have no microsite.
  if (event.is_external && event.external_url) redirect(event.external_url);

  const [pages, committees] = await Promise.all([
    getEventPages(event.id),
    getEventCommittees(event.id),
  ]);

  const base = `/events/${event.slug}`;
  const links: SubNavLink[] = pages
    .filter((p) => p.kind !== "committee")
    .map((p) => ({
      href: p.slug === "home" ? base : `${base}/${p.slug}`,
      label: p.slug === "home" ? "Overview" : p.title,
    }));

  const dropdownLinks: SubNavLink[] = committees.map((c) => ({
    href: `${base}/committees/${c.slug}`,
    label: c.name,
  }));
  const dropdownLabel =
    committees.length > 0 && committees.every((c) => c.kind === "bench") ? "Benches" : "Committees";

  return (
    <ThemeProvider theme={event.theme} className="flex min-h-screen flex-col">
      <EventSubNav
        homeHref={base}
        eventName={event.name}
        links={links}
        dropdownLabel={dropdownLabel}
        dropdownLinks={dropdownLinks}
        registration={
          event.enable_native_reg
            ? { href: `${base}/register` }
            : event.registration_open
              ? { href: "/contact" }
              : null
        }
      />
      <div className="flex-1">{children}</div>
    </ThemeProvider>
  );
}
