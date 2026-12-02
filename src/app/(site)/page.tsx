import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import { JsonLd } from "@/components/seo/JsonLd";
import { eventJsonLd, organizationJsonLd } from "@/lib/seo";
import { createClient } from "@/lib/supabase/server";
import { DitheredFocalVisual } from "@/components/DitheredFocalVisual";
import { LiveDot } from "@/components/hub/LiveDot";
import {
  DrawRule,
  HeroFade,
  HeroLines,
  HeroParallax,
  Reveal,
  Stagger,
  StaggerItem,
} from "@/components/motion/HomeMotion";
import { EVENT_TYPE_LABEL, formatDateRange } from "@/lib/format";
import { HOME_SETTING_KEY, parseHomeContent } from "@/lib/home-content";
import type { Event } from "@/types/database";

const HOME_DESCRIPTION =
  "Model UN, Moot Court and Intra-MUN at Legacy School Bangalore: conferences, resources and the people behind them.";

export const metadata: Metadata = {
  title: "Legacy MUN Society",
  description: HOME_DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: { title: "Legacy MUN Society", description: HOME_DESCRIPTION, url: "/" },
};

type SecretariatMember = {
  id: string;
  name: string;
  role: string;
  photoUrl: string | null;
};

function getInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

async function getHomeData() {
  const supabase = await createClient();
  const today = new Date().toISOString().slice(0, 10);

  const [flagshipRes, secretariatRes, settingRes] = await Promise.all([
    supabase
      .from("events")
      .select("*")
      .eq("type", "mun")
      .eq("is_external", false)
      .in("status", ["published", "live"])
      .gte("end_date", today)
      .order("start_date", { ascending: true })
      .limit(1),
    // Society-wide executive members only, in the order set in the admin panel.
    supabase
      .from("secretariat")
      .select("id, name, title, photo_url")
      .eq("is_published", true)
      .is("event_id", null)
      .eq("tier", "executive")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true })
      .limit(12),
    supabase.from("society_settings").select("value").eq("key", HOME_SETTING_KEY).maybeSingle(),
  ]);

  const content = parseHomeContent(settingRes.data?.value);
  const secretariat: SecretariatMember[] = (secretariatRes.data ?? [])
    .slice(0, content.secretariat.limit)
    .map((m) => ({ id: m.id, name: m.name, role: m.title, photoUrl: m.photo_url }));

  return {
    content,
    flagship: (flagshipRes.data?.[0] ?? null) as Event | null,
    secretariat,
  };
}

async function HomeContent() {
  const { content, flagship, secretariat } = await getHomeData();
  const { hero, campus } = content;

  return (
    <>
      <JsonLd data={flagship ? [organizationJsonLd(), eventJsonLd(flagship)] : organizationJsonLd()} />

      {/* HERO: stacked on phones/tablets, two columns from lg. Content is capped on ultrawide screens. */}
      <section className="relative w-full overflow-hidden lg:min-h-[max(34rem,calc(100svh-88px))]">
        {/* Desktop-only blueprint grid, fading out toward the bottom and left. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 hidden bg-[linear-gradient(to_right,rgba(93,168,240,0.07)_1px,transparent_1px),linear-gradient(to_bottom,rgba(93,168,240,0.07)_1px,transparent_1px)] bg-[size:64px_64px] [mask-image:radial-gradient(ellipse_at_75%_40%,black,transparent_70%)] lg:block"
        />
        <div className="mx-auto grid w-full max-w-[1680px] grid-cols-1 px-5 sm:px-8 lg:min-h-[inherit] lg:grid-cols-2 lg:items-stretch lg:px-14 lg:pt-16">
          <div className="relative z-10 flex flex-col justify-center pb-10 pt-6 sm:pb-12 sm:pt-8 lg:py-16 lg:pr-10 xl:pr-16">
            <HeroFade>
              <p className="font-sans text-[13px] font-medium tracking-[0.02em] text-[#B5E582] sm:text-xs">
                {hero.eyebrow}
              </p>
            </HeroFade>
            <HeroLines
              className="mt-4 font-serif text-[clamp(2.25rem,10.5vw,3.75rem)] font-normal leading-[1.02] tracking-[-0.015em] text-[#EEF5FC] sm:mt-5 sm:text-[clamp(3rem,8vw,4.5rem)] lg:text-[clamp(3.25rem,5.2vw,5.5rem)]"
              lines={[
                { text: hero.line1 },
                { text: hero.line2, className: "text-[#5DA8F0]" },
                { text: hero.line3, className: "text-[#88C64B]" },
              ]}
            />
            <HeroFade delay={0.35}>
              <p className="mt-6 max-w-xl text-base leading-relaxed text-[#C6DEF5] sm:mt-7 md:text-lg">
                {hero.body}
              </p>
            </HeroFade>
            <HeroFade delay={0.5} className="mt-8 flex flex-col gap-3 min-[420px]:flex-row min-[420px]:flex-wrap min-[420px]:items-center sm:mt-9">
              <Link
                href={hero.primary_href}
                className="group inline-flex items-center justify-center gap-2 rounded-sm bg-[#EEF5FC] px-7 py-3.5 font-sans text-sm font-semibold tracking-[-0.01em] text-[#092C52] shadow-sm transition-colors hover:bg-[#D5E7FA]"
              >
                {hero.primary_label}
                <ArrowUpRight
                  size={16}
                  className="transition-transform duration-200 group-hover:translate-x-[2px] group-hover:-translate-y-[2px]"
                />
              </Link>
              <Link
                href={hero.secondary_href}
                className="inline-flex items-center justify-center gap-2 rounded-sm border border-white/20 bg-white/[0.06] px-7 py-3.5 font-sans text-sm font-semibold tracking-[-0.01em] text-[#EEF5FC] transition-colors hover:border-white/35 hover:bg-white/[0.11]"
              >
                {hero.secondary_label}
              </Link>
            </HeroFade>
          </div>

          {/* Visual: fixed fluid height when stacked (above the text on phones/tablets), fills the column on desktop. */}
          <HeroParallax className="relative z-0 order-first -mx-5 -mb-14 h-[clamp(17rem,86vw,30rem)] sm:-mx-8 sm:-mb-20 lg:order-none lg:mx-0 lg:-mr-14 lg:mb-0 lg:h-auto min-[1680px]:-mr-[calc(3.5rem+(100vw-1680px)/2)]">
            {/* Phone/tablet poster treatment: glow, rings and a fade so the artwork melts into the page. */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
              <div className="absolute inset-0 bg-[radial-gradient(closest-side_at_50%_50%,rgba(93,168,240,0.34),rgba(21,101,180,0.12)_60%,transparent_100%)]" />
              <svg className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid meet" viewBox="0 0 200 200" fill="none">
                <circle cx="100" cy="100" r="96" stroke="#5DA8F0" strokeOpacity="0.35" strokeWidth="0.5" />
                <circle cx="100" cy="100" r="74" stroke="#88C64B" strokeOpacity="0.35" strokeWidth="0.5" strokeDasharray="1.5 3" />
                <circle cx="100" cy="100" r="52" stroke="#5DA8F0" strokeOpacity="0.25" strokeWidth="0.5" />
              </svg>
              <div className="absolute inset-x-0 top-0 h-px bg-[#255A91] lg:hidden" />
              <div className="absolute inset-y-0 left-5 w-px bg-gradient-to-b from-[#255A91]/70 to-transparent sm:left-8 lg:hidden" />
            </div>
            {/* Fade only the statue (not the rings) into the page on phones/tablets. */}
            <div className="h-full [mask-image:linear-gradient(to_bottom,black_55%,transparent_100%)] lg:[mask-image:none]">
              <DitheredFocalVisual src="/focal.png" />
            </div>
          </HeroParallax>
        </div>
      </section>

      {/* FLAGSHIP CONFERENCE BAND (MOVED BELOW HERO) */}
      <section
        aria-label="Featured flagship event"
        className="w-full border-t border-[#255A91] bg-[#072240] px-6 py-14 md:px-10 lg:px-14 lg:py-20"
      >
        <Reveal>
        {flagship ? (
          <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <div className="flex flex-wrap items-center gap-4">
                {flagship.registration_open && (
                  <div className="inline-flex items-center border border-[#689F38] bg-[#1F3A12] px-3 py-1.5 [&_*]:!text-[#D7F0BC]">
                    <LiveDot label="Registrations Open" />
                  </div>
                )}
                <span className="font-sans text-[13px] font-medium tracking-[0.02em] text-[#9CC5F0]">
                  {EVENT_TYPE_LABEL[flagship.type]}
                </span>
              </div>

              <h2 className="mt-5 font-serif text-4xl font-normal tracking-[-0.02em] text-[#EEF5FC] sm:text-5xl lg:text-6xl">
                {flagship.name}
              </h2>
              {flagship.tagline && (
                <p className="mt-2 font-serif text-lg italic text-[#B8D8F8] sm:text-xl">
                  {flagship.tagline}
                </p>
              )}
              {flagship.description && (
                <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#C6DEF5]">
                  {flagship.description}
                </p>
              )}
            </div>

            <div className="flex flex-col justify-between gap-8 border-t border-white/15 pt-8 lg:col-span-5 lg:border-t-0 lg:border-l lg:border-[#255A91] lg:pt-0 lg:pl-12">
              <dl className="grid grid-cols-2 gap-8">
                <div>
                  <dt className="font-sans text-[13px] font-medium tracking-[0.02em] text-[#9CC5F0]">
                    Dates
                  </dt>
                  <dd className="mt-1.5 font-mono text-sm font-medium text-[#EEF5FC]">
                    {formatDateRange(flagship.start_date, flagship.end_date)}
                  </dd>
                </div>
                <div>
                  <dt className="font-sans text-[13px] font-medium tracking-[0.02em] text-[#9CC5F0]">
                    Venue
                  </dt>
                  <dd className="mt-1.5 font-mono text-sm font-medium text-[#EEF5FC]">
                    {flagship.venue ?? "To be announced"}
                  </dd>
                </div>
              </dl>

              <div>
                <Link
                  href={`/events/${flagship.slug}`}
                  className="group inline-flex items-center gap-2 rounded-sm bg-[#EEF5FC] px-6 py-3.5 font-sans text-xs font-bold uppercase tracking-[0.08em] text-[#092C52] transition-colors hover:bg-[#D5E7FA]"
                >
                  <span>{content.flagship.cta_label}</span>
                  <ArrowUpRight
                    size={15}
                    className="transition-transform duration-200 group-hover:translate-x-[2px] group-hover:-translate-y-[2px]"
                  />
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <p className="text-sm leading-relaxed text-[#C6DEF5]">{content.flagship.empty_text}</p>
        )}
        </Reveal>
      </section>

      {/* SECRETARIAT BAND (hidden until at least one member is published) */}
      {secretariat.length > 0 && (
      <section
        aria-labelledby="secretariat-heading"
        className="w-full border-t border-[#255A91] bg-[#0B335E]"
      >
        <Reveal className="flex flex-col justify-between gap-4 border-b border-[#255A91] px-6 py-9 md:flex-row md:items-end md:px-10 lg:px-14 lg:py-10">
          <div>
            <p className="font-sans text-[13px] font-medium tracking-[0.02em] text-[#B5E582]">
              {content.secretariat.eyebrow}
            </p>
            <h2
              id="secretariat-heading"
              className="mt-2 font-serif text-4xl font-normal tracking-[-0.02em] text-[#EEF5FC] sm:text-5xl"
            >
              {content.secretariat.heading}
            </h2>
          </div>
          <Link
            href="/secretariat"
            className="group inline-flex items-center gap-2 self-start rounded-sm border border-white/20 bg-white/[0.05] px-5 py-2.5 font-sans text-xs font-semibold uppercase tracking-[0.08em] text-[#EEF5FC] transition-colors hover:border-white/35 hover:bg-white/[0.1] md:self-auto"
          >
            <span>{content.secretariat.button_label}</span>
            <ArrowUpRight
              size={14}
              className="transition-transform duration-200 group-hover:translate-x-[2px] group-hover:-translate-y-[2px]"
            />
          </Link>
        </Reveal>

        <Stagger
          gap={0.12}
          className={`grid divide-y divide-[#255A91] sm:grid-cols-2 lg:divide-x lg:divide-y-0 ${
            secretariat.length === 1 ? "lg:grid-cols-1" : secretariat.length === 2 ? "lg:grid-cols-2" : secretariat.length === 3 ? "lg:grid-cols-3" : "lg:grid-cols-4"
          }`}
        >
          {secretariat.map((member) => (
            <StaggerItem
              key={member.id}
              className="group flex min-h-[400px] flex-col justify-between px-6 py-9 transition-colors duration-300 hover:bg-white/[0.035] md:px-10 lg:min-h-[440px] lg:px-8 xl:px-12"
            >
              <div>
                <div className="aspect-[4/3] w-full overflow-hidden border border-[#255A91] bg-[#082546]">
                  {member.photoUrl ? (
                    <img
                      src={member.photoUrl}
                      alt={member.name}
                      className="h-full w-full object-cover object-top transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] motion-safe:group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col justify-between p-4">
                      <span className="font-sans text-[13px] font-medium tracking-[0.02em] text-[#9CC5F0]/75">
                        Portrait pending
                      </span>
                      <span className="font-serif text-4xl font-normal tracking-[-0.02em] text-[#EEF5FC]/80">
                        {getInitials(member.name)}
                      </span>
                    </div>
                  )}
                </div>

                <h3 className="mt-5 font-serif text-2xl font-normal tracking-[-0.02em] text-[#EEF5FC] sm:text-3xl">
                  {member.name}
                </h3>
                <p className="mt-1.5 font-sans text-[13px] font-medium tracking-[0.02em] text-[#C6DEF5]">
                  {member.role}
                </p>
              </div>
              <DrawRule className="mt-8 h-px w-10 bg-[#689F38]" />
            </StaggerItem>
          ))}
        </Stagger>
      </section>
      )}

      {/* CAMPUS LOCATION BAND */}
      <section
        aria-labelledby="location-heading"
        className="w-full border-t border-[#255A91] bg-[#072240]"
      >
        <Reveal className="grid min-h-[480px] lg:min-h-[560px] lg:grid-cols-12">
          <div className="flex flex-col justify-between gap-10 px-6 py-12 md:px-10 lg:col-span-5 lg:border-r lg:border-[#255A91] lg:px-14 lg:py-16">
            <div>
              <p className="font-sans text-[13px] font-medium tracking-[0.02em] text-[#B5E582]">
                {campus.eyebrow}
              </p>
              <h2
                id="location-heading"
                className="mt-3 font-serif text-4xl font-normal tracking-[-0.02em] text-[#EEF5FC] sm:text-5xl"
              >
                {campus.heading}
              </h2>
              <p className="mt-5 flex items-start gap-2.5 text-sm leading-relaxed text-[#C6DEF5] md:text-base">
                <MapPin size={17} className="mt-1 shrink-0 text-[#88C64B]" />
                <span>{campus.address}</span>
              </p>
            </div>

            <div className="space-y-8">
              <dl className="border-t border-white/15 pt-6">
                <div>
                  <dt className="font-sans text-[13px] font-medium tracking-[0.02em] text-[#9CC5F0]">
                    {campus.transit_label}
                  </dt>
                  <dd className="mt-1 font-mono text-xs font-medium text-[#EEF5FC]">
                    {campus.transit_value}
                  </dd>
                </div>
              </dl>

              <div>
                <a
                  href={campus.maps_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex items-center gap-2 rounded-sm bg-[#EEF5FC] px-6 py-3 font-sans text-xs font-bold uppercase tracking-[0.08em] text-[#092C52] transition-colors hover:bg-[#D5E7FA]"
                >
                  <span>{campus.maps_button_label}</span>
                  <ArrowUpRight
                    size={15}
                    className="transition-transform duration-200 group-hover:translate-x-[2px] group-hover:-translate-y-[2px]"
                  />
                </a>
              </div>
            </div>
          </div>

          <div className="relative min-h-[440px] w-full bg-[#092C52] lg:col-span-7 lg:min-h-[560px]">
            <iframe
              title={`${campus.heading} map`}
              src={campus.map_embed_url}
              className="h-full min-h-[440px] w-full border-0 opacity-85 contrast-125 invert hue-rotate-180 saturate-50 lg:min-h-[560px]"
              loading="lazy"
            />
            <div className="pointer-events-none absolute inset-0 border-t border-[#255A91] lg:border-t-0" />
          </div>
        </Reveal>
      </section>
    </>
  );
}

export default function HomePage() {
  return (
    <main className="flex-1 bg-[#092C52] text-[#E8F1FA]">
      <Suspense fallback={<div className="min-h-[70vh]" aria-busy="true" />}>
        <HomeContent />
      </Suspense>
    </main>
  );
}