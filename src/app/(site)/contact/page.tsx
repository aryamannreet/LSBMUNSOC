import { Suspense } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import MaskedHeading from "@/components/motion/EditorialMotion";
import { EVENT_TYPE_LABEL } from "@/lib/format";
import type { Event, Json } from "@/types/database";
import { InquiryForm } from "./InquiryForm";

export const metadata = {
  title: "Contact | Legacy MUN Society",
  description: "Register for open events or send the society a general inquiry.",
};

interface QuickLink {
  key: string;
  label: string;
  title: string;
  description: string;
  href: string;
  external: boolean;
}

/** Optional admin-managed Google Forms: society_settings.quick_links = [{title, description, url}]. */
function readExtraLinks(value: Json | undefined): QuickLink[] {
  if (!Array.isArray(value)) return [];
  const out: QuickLink[] = [];
  value.forEach((item, i) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return;
    const { title, description, url } = item;
    if (typeof title !== "string" || typeof url !== "string") return;
    if (!/^https:\/\//i.test(url)) return;
    out.push({
      key: `form-${i}`,
      label: "Google Form",
      title,
      description: typeof description === "string" ? description : "",
      href: url,
      external: true,
    });
  });
  return out;
}

async function QuickLaunch() {
  const supabase = await createClient();
  const [eventsRes, linksRes] = await Promise.all([
    supabase
      .from("events")
      .select("*")
      .eq("registration_open", true)
      .in("status", ["published", "live"])
      .order("start_date", { ascending: true }),
    supabase
      .from("society_settings")
      .select("value")
      .eq("key", "quick_links")
      .eq("is_public", true)
      .maybeSingle(),
  ]);

  const eventLinks: QuickLink[] = ((eventsRes.data ?? []) as Event[]).flatMap((e) => {
    const external = e.is_external && !!e.external_url;
    if (e.is_external && !e.external_url) return [];
    return [
      {
        key: e.id,
        label: external ? "External portal" : "Native portal",
        title: `${e.name} registration`,
        description: `${EVENT_TYPE_LABEL[e.type]}${e.tagline ? ` · ${e.tagline}` : ""}`,
        href: external ? (e.external_url as string) : `/events/${e.slug}`,
        external,
      },
    ];
  });

  const links = [...eventLinks, ...readExtraLinks(linksRes.data?.value)];

  return (
      <section aria-labelledby="quick-launch" className="mt-14">
        <h2 id="quick-launch" className="meta-mono mb-4 text-ink/60">
          Quick launch
        </h2>
        {links.length > 0 ? (
          <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {links.map((l) => {
              const inner = (
                <>
                  <span className="meta-mono text-ink/50">{l.label}</span>
                  <span className="mt-3 block font-serif text-xl font-bold text-primary">{l.title}</span>
                  {l.description && (
                    <span className="mt-2 block text-sm text-ink/70">{l.description}</span>
                  )}
                  <ArrowUpRight
                    size={18}
                    aria-hidden="true"
                    className="mt-6 text-primary transition-transform duration-200 group-hover:translate-x-[3px] group-hover:-translate-y-[3px]"
                  />
                </>
              );
              return (
                <li key={l.key}>
                  {l.external ? (
                    <a
                      href={l.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="surface-card group block h-full p-6"
                    >
                      {inner}
                    </a>
                  ) : (
                    <Link href={l.href} className="surface-card group block h-full p-6">
                      {inner}
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-sm text-ink/60">No registrations are open right now.</p>
        )}
      </section>
  );
}

export default function ContactPage() {
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-5 py-14 md:px-8 md:py-20">
      <p className="meta-mono mb-4 text-ink/60">Get in touch</p>
      <MaskedHeading
        as="h1"
        lines={["Contact"]}
        className="font-serif text-5xl font-bold text-primary md:text-6xl"
      />

      <Suspense fallback={<div className="mt-14 min-h-40" aria-busy="true" />}>
        <QuickLaunch />
      </Suspense>

      <section aria-labelledby="inquiry" className="mt-16 grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <h2 id="inquiry" className="font-serif text-3xl font-bold text-primary">
            General inquiry
          </h2>
          <div className="accent-rule my-5 w-16" />
          <p className="text-sm leading-relaxed text-ink/75">
            Questions about membership, partnerships or hosting a delegation? Send us a note and
            the secretariat will reply by email.
          </p>
        </div>
        <div className="lg:col-span-8">
          <InquiryForm />
        </div>
      </section>
    </main>
  );
}
