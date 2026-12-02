import { Suspense } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { PageHero } from "@/components/hub/PageHero";
import { Reveal } from "@/components/motion/HomeMotion";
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
      <section
        aria-labelledby="quick-launch"
        className="w-full border-t border-[#255A91] bg-[#072240] px-5 py-12 sm:px-8 lg:px-14 lg:py-16"
      >
        <div className="mx-auto w-full max-w-[1680px]">
        <h2 id="quick-launch" className="mb-6 font-sans text-[13px] font-medium tracking-[0.02em] text-[#B5E582]">
          Quick launch
        </h2>
        {links.length > 0 ? (
          <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {links.map((l) => {
              const inner = (
                <>
                  <span className="meta-mono text-[#9CC5F0]">{l.label}</span>
                  <span className="mt-3 block font-serif text-xl font-normal text-[#EEF5FC]">{l.title}</span>
                  {l.description && (
                    <span className="mt-2 block text-sm text-[#C6DEF5]">{l.description}</span>
                  )}
                  <ArrowUpRight
                    size={18}
                    aria-hidden="true"
                    className="mt-6 text-[#EEF5FC] transition-transform duration-200 group-hover:translate-x-[3px] group-hover:-translate-y-[3px]"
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
                      className="group block h-full border border-[#255A91] bg-[#0B335E] p-6 transition-colors duration-300 hover:bg-[#103E70]"
                    >
                      {inner}
                    </a>
                  ) : (
                    <Link
                      href={l.href}
                      className="group block h-full border border-[#255A91] bg-[#0B335E] p-6 transition-colors duration-300 hover:bg-[#103E70]"
                    >
                      {inner}
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-sm text-[#9CC5F0]">No registrations are open right now.</p>
        )}
        </div>
      </section>
  );
}

export default function ContactPage() {
  return (
    <main className="flex-1 bg-[#092C52] text-[#E8F1FA]">
      <PageHero eyebrow="Get in touch" title="Contact" />

      <Suspense fallback={<div className="min-h-40 border-t border-[#255A91]" aria-busy="true" />}>
        <QuickLaunch />
      </Suspense>

      <section
        aria-labelledby="inquiry"
        className="w-full border-t border-[#255A91] bg-[#0B335E] px-5 py-12 sm:px-8 lg:px-14 lg:py-16"
      >
        <Reveal className="mx-auto grid w-full max-w-[1680px] gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2
              id="inquiry"
              className="font-serif text-4xl font-normal tracking-[-0.02em] text-[#EEF5FC] sm:text-5xl"
            >
              General inquiry
            </h2>
            <div className="my-5 h-0.5 w-16 bg-[#88C64B]" />
            <p className="text-sm leading-relaxed text-[#C6DEF5] md:text-base">
              Questions about membership, partnerships or hosting a delegation? Send us a note and
              the secretariat will reply by email.
            </p>
          </div>
          <div className="lg:col-span-8">
            <InquiryForm />
          </div>
        </Reveal>
      </section>
    </main>
  );
}
