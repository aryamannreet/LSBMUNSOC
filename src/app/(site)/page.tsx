import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import { JsonLd } from "@/components/seo/JsonLd";
import { eventJsonLd, organizationJsonLd } from "@/lib/seo";
import { createClient } from "@/lib/supabase/server";
import { DitheredFocalVisual } from "@/components/DitheredFocalVisual";
import { LiveDot } from "@/components/hub/LiveDot";
import { EVENT_TYPE_LABEL, formatDateRange } from "@/lib/format";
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
  department?: string | null;
  photoUrl?: string | null;
};

const FALLBACK_SECRETARIAT: SecretariatMember[] = [
  {
    id: "01",
    name: "Executive Officer",
    role: "Secretary-General",
    department: "Secretariat",
    photoUrl: null,
  },
  {
    id: "02",
    name: "Operations Lead",
    role: "Director-General",
    department: "Secretariat",
    photoUrl: null,
  },
  {
    id: "03",
    name: "Advocacy Chair",
    role: "Head of Moot Court",
    department: "Moot Bench",
    photoUrl: null,
  },
  {
    id: "04",
    name: "Delegation Lead",
    role: "Head of Delegate Affairs",
    department: "Outreach",
    photoUrl: null,
  },
];

function getInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function normalizeSecretariatRows(rows: Record<string, unknown>[] | null | undefined): SecretariatMember[] {
  if (!rows || rows.length === 0) return FALLBACK_SECRETARIAT;

  return rows.map((row, index) => {
    const rawName =
      (typeof row.name === "string" && row.name) ||
      (typeof row.full_name === "string" && row.full_name) ||
      `Officer 0${index + 1}`;
    const rawRole =
      (typeof row.role === "string" && row.role) ||
      (typeof row.title === "string" && row.title) ||
      (typeof row.position === "string" && row.position) ||
      "Executive Board";
    const rawDept =
      (typeof row.department === "string" && row.department) ||
      (typeof row.portfolio === "string" && row.portfolio) ||
      null;
    const rawPhoto =
      (typeof row.photo_url === "string" && row.photo_url) ||
      (typeof row.avatar_url === "string" && row.avatar_url) ||
      (typeof row.image_url === "string" && row.image_url) ||
      null;

    return {
      id: typeof row.id === "string" || typeof row.id === "number" ? String(row.id) : `sec-${index + 1}`,
      name: rawName,
      role: rawRole,
      department: rawDept,
      photoUrl: rawPhoto,
    };
  });
}

async function getHomeData() {
  const supabase = await createClient();
  const today = new Date().toISOString().slice(0, 10);

  const [flagshipRes, secretariatRes] = await Promise.all([
    supabase
      .from("events")
      .select("*")
      .eq("type", "mun")
      .eq("is_external", false)
      .in("status", ["published", "live"])
      .gte("end_date", today)
      .order("start_date", { ascending: true })
      .limit(1),
    supabase.from("secretariat").select("*").limit(4),
  ]);

  return {
    flagship: (flagshipRes.data?.[0] ?? null) as Event | null,
    secretariat: normalizeSecretariatRows(secretariatRes.data as Record<string, unknown>[] | null),
  };
}

async function HomeContent() {
  const { flagship, secretariat } = await getHomeData();

  return (
    <>
      <JsonLd data={flagship ? [organizationJsonLd(), eventJsonLd(flagship)] : organizationJsonLd()} />

      {/* PURE ABOVE-THE-FOLD HERO STAGE */}
      <section className="relative flex min-h-[calc(100vh-88px)] w-full flex-col justify-between px-6 pt-12 pb-0 md:px-10 lg:flex-row lg:items-stretch lg:px-14 lg:pt-16">
        <div className="relative z-10 flex w-full flex-col justify-center pb-14 lg:w-[50%] lg:pr-10 lg:pb-20">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#B5E582]">
              Legacy School Bangalore // Bengaluru
            </p>
            <h1 className="mt-5 font-serif text-5xl font-normal uppercase leading-[0.94] tracking-[-0.02em] text-[#EEF5FC] sm:text-6xl xl:text-[5.25rem]">
              <span className="block">Model UN.</span>
              <span className="block text-[#5DA8F0]">Moot Court.</span>
              <span className="block text-[#88C64B]">Intra-MUN.</span>
            </h1>
            <p className="mt-7 max-w-xl text-base leading-relaxed text-[#C6DEF5] md:text-lg">
              The Legacy MUN Society trains students to research, argue and negotiate. We host
              conferences, send delegations, and publish the resources we wish we had on day one.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-3.5">
              <Link
                href="/conferences"
                className="group inline-flex items-center gap-2 rounded-sm bg-[#EEF5FC] px-7 py-3.5 font-sans text-sm font-semibold tracking-[-0.01em] text-[#092C52] shadow-sm transition-colors hover:bg-[#D5E7FA]"
              >
                Explore Conferences
                <ArrowUpRight
                  size={16}
                  className="transition-transform duration-200 group-hover:translate-x-[2px] group-hover:-translate-y-[2px]"
                />
              </Link>
              <Link
                href="/resources"
                className="inline-flex items-center gap-2 rounded-sm border border-white/20 bg-white/[0.06] px-7 py-3.5 font-sans text-sm font-semibold tracking-[-0.01em] text-[#EEF5FC] transition-colors hover:border-white/35 hover:bg-white/[0.11]"
              >
                Delegate Resources
              </Link>
            </div>
          </div>
        </div>

        <div className="relative z-0 flex w-full items-end justify-end lg:w-[50%]">
          <DitheredFocalVisual src="/focal.png" />
        </div>
      </section>

      {/* FLAGSHIP CONFERENCE BAND (MOVED BELOW HERO) */}
      <section
        aria-label="Featured flagship event"
        className="w-full border-t border-[#255A91] bg-[#072240] px-6 py-14 md:px-10 lg:px-14 lg:py-20"
      >
        {flagship ? (
          <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <div className="flex flex-wrap items-center gap-4">
                {flagship.registration_open && (
                  <div className="inline-flex items-center border border-[#689F38] bg-[#1F3A12] px-3 py-1.5 [&_*]:!text-[#D7F0BC]">
                    <LiveDot label="Registrations Open" />
                  </div>
                )}
                <span className="font-mono text-xs uppercase tracking-[0.12em] text-[#9CC5F0]">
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
                  <dt className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#9CC5F0]">
                    Dates
                  </dt>
                  <dd className="mt-1.5 font-mono text-sm font-medium text-[#EEF5FC]">
                    {formatDateRange(flagship.start_date, flagship.end_date)}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#9CC5F0]">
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
                  <span>Open the microsite</span>
                  <ArrowUpRight
                    size={15}
                    className="transition-transform duration-200 group-hover:translate-x-[2px] group-hover:-translate-y-[2px]"
                  />
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <p className="text-sm leading-relaxed text-[#C6DEF5]">
            Our next flagship conference will be announced soon. Browse the directory for past and
            upcoming events.
          </p>
        )}
      </section>

      {/* SECRETARIAT BAND */}
      <section
        aria-labelledby="secretariat-heading"
        className="w-full border-t border-[#255A91] bg-[#0B335E]"
      >
        <div className="flex flex-col justify-between gap-4 border-b border-[#255A91] px-6 py-9 md:flex-row md:items-end md:px-10 lg:px-14 lg:py-10">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#B5E582]">
              Executive Board // 2026–27
            </p>
            <h2
              id="secretariat-heading"
              className="mt-2 font-serif text-4xl font-normal tracking-[-0.02em] text-[#EEF5FC] sm:text-5xl"
            >
              The Secretariat
            </h2>
          </div>
          <Link
            href="/secretariat"
            className="group inline-flex items-center gap-2 self-start rounded-sm border border-white/20 bg-white/[0.05] px-5 py-2.5 font-sans text-xs font-semibold uppercase tracking-[0.08em] text-[#EEF5FC] transition-colors hover:border-white/35 hover:bg-white/[0.1] md:self-auto"
          >
            <span>Full Roster</span>
            <ArrowUpRight
              size={14}
              className="transition-transform duration-200 group-hover:translate-x-[2px] group-hover:-translate-y-[2px]"
            />
          </Link>
        </div>

        <div className="grid divide-y divide-[#255A91] sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-y-0">
          {secretariat.map((member) => (
            <div
              key={member.id}
              className="flex min-h-[400px] flex-col justify-between px-6 py-9 transition-colors hover:bg-white/[0.025] md:px-10 lg:min-h-[440px] lg:px-8 xl:px-12"
            >
              <div>
                <div className="aspect-[4/3] w-full overflow-hidden border border-[#255A91] bg-[#082546]">
                  {member.photoUrl ? (
                    <img
                      src={member.photoUrl}
                      alt={member.name}
                      className="h-full w-full object-cover object-top"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col justify-between p-4">
                      <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#9CC5F0]/75">
                        PORTRAIT // UNASSIGNED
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
                <p className="mt-1.5 font-mono text-xs uppercase tracking-[0.08em] text-[#C6DEF5]">
                  {member.role}
                </p>
              </div>
              <div className="mt-8 h-px w-10 bg-[#689F38]" />
            </div>
          ))}
        </div>
      </section>

      {/* CAMPUS LOCATION BAND */}
      <section
        aria-labelledby="location-heading"
        className="w-full border-t border-[#255A91] bg-[#072240]"
      >
        <div className="grid min-h-[480px] lg:min-h-[560px] lg:grid-cols-12">
          <div className="flex flex-col justify-between gap-10 px-6 py-12 md:px-10 lg:col-span-5 lg:border-r lg:border-[#255A91] lg:px-14 lg:py-16">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#B5E582]">
                Campus & Venue
              </p>
              <h2
                id="location-heading"
                className="mt-3 font-serif text-4xl font-normal tracking-[-0.02em] text-[#EEF5FC] sm:text-5xl"
              >
                Legacy School Bangalore
              </h2>
              <p className="mt-5 flex items-start gap-2.5 text-sm leading-relaxed text-[#C6DEF5] md:text-base">
                <MapPin size={17} className="mt-1 shrink-0 text-[#88C64B]" />
                <span>
                  6/1A, 6/2, Byrathi, Hennur–Bagalur Main Road, Bengaluru, Karnataka 560077, India
                </span>
              </p>
            </div>

            <div className="space-y-8">
              <dl className="border-t border-white/15 pt-6">
                <div>
                  <dt className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#9CC5F0]">
                    Transit Access
                  </dt>
                  <dd className="mt-1 font-mono text-xs font-medium text-[#EEF5FC]">
                    25 min from BLR Airport
                  </dd>
                </div>
              </dl>

              <div>
                <a
                  href="https://maps.google.com/?q=Legacy+School+Bangalore+Byrathi"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex items-center gap-2 rounded-sm bg-[#EEF5FC] px-6 py-3 font-sans text-xs font-bold uppercase tracking-[0.08em] text-[#092C52] transition-colors hover:bg-[#D5E7FA]"
                >
                  <span>Open in Google Maps</span>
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
              title="Legacy School Bangalore Map"
              src="https://www.openstreetmap.org/export/embed.html?bbox=77.6360%2C13.0540%2C77.6610%2C13.0730&layer=mapnik&marker=13.0637%2C77.6486"
              className="h-full min-h-[440px] w-full border-0 opacity-85 contrast-125 invert hue-rotate-180 saturate-50 lg:min-h-[560px]"
              loading="lazy"
            />
            <div className="pointer-events-none absolute inset-0 border-t border-[#255A91] lg:border-t-0" />
          </div>
        </div>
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