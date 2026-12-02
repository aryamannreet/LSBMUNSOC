import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { PageHero } from "@/components/hub/PageHero";
import { ComingSoonState } from "@/components/ComingSoonState";
import { EditorialRule, PortraitFrame } from "@/components/motion/EditorialMotion";
import type { Secretariat, SecretariatTier } from "@/types/database";

export const metadata = {
  title: "Secretariat | Legacy MUN Society",
  description: "The students who run the Legacy MUN Society.",
};

const TIERS: { tier: SecretariatTier; label: string }[] = [
  { tier: "executive", label: "Executive Secretariat" },
  { tier: "head", label: "Heads of MUN / Moot Court" },
];

function initials(name: string) {
  return name
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

async function SecretariatGrid() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("secretariat")
    .select("*")
    .eq("is_published", true)
    .order("sort_order", { ascending: true });

  const members = (data ?? []) as Secretariat[];

  return (
    <>
      {TIERS.map(({ tier, label }) => {
        const group = members.filter((m) => (m.tier ?? "executive") === tier);
        if (group.length === 0) return null;
        return (
          <section key={tier} className="w-full border-t border-[#255A91] bg-[#072240] px-5 py-12 sm:px-8 lg:px-14 lg:py-16" aria-labelledby={`tier-${tier}`}>
            <h2 id={`tier-${tier}`} className="mb-4 font-sans text-[13px] font-medium tracking-[0.02em] text-[#B5E582]">
              {label}
            </h2>
            <EditorialRule variant="accent" className="max-w-16" />
            <ul className="mx-auto mt-10 grid max-w-[1680px] gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
              {group.map((m) => (
                <li key={m.id}>
                  <PortraitFrame className="border border-[#255A91] bg-[#082546]">
                    {m.photo_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={m.photo_url} alt={m.name} />
                    ) : (
                      <div
                        aria-label={`${m.name}, photo not available`}
                        className="flex items-center justify-center bg-[#082546] font-serif text-5xl text-[#EEF5FC]/70"
                      >
                        {initials(m.name)}
                      </div>
                    )}
                  </PortraitFrame>
                  <p className="meta-mono mt-4 text-[#9CC5F0]">{m.title}</p>
                  <h3 className="mt-1 font-serif text-2xl font-normal text-[#EEF5FC]">{m.name}</h3>
                  {m.grade && <p className="meta-mono mt-1 text-[#9CC5F0]/80">Grade {m.grade}</p>}
                  {m.bio && <p className="mt-3 text-sm leading-relaxed text-[#C6DEF5]">{m.bio}</p>}
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      {members.length === 0 && (
        <div className="border-t border-[#255A91] bg-[#072240]">
          <ComingSoonState
            tone="dark"
            eyebrow="Secretariat"
            title="Secretariat roster coming soon"
            message="The secretariat members for this term have not been published yet. Please check back later."
          />
        </div>
      )}
    </>
  );
}

export default function SecretariatPage() {
  return (
    <main className="flex-1 bg-[#092C52] text-[#E8F1FA]">
      <PageHero
        eyebrow="The people"
        title="Secretariat"
        description="Students who plan the conferences, train the delegates and run the society."
      />
      <Suspense fallback={<div className="min-h-[50vh] border-t border-[#255A91]" aria-busy="true" />}>
        <SecretariatGrid />
      </Suspense>
    </main>
  );
}
