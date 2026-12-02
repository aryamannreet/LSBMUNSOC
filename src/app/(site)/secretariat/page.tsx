import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { ComingSoonState } from "@/components/ComingSoonState";
import MaskedHeading, { EditorialRule, PortraitFrame } from "@/components/motion/EditorialMotion";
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
          <section key={tier} className="mt-16" aria-labelledby={`tier-${tier}`}>
            <h2 id={`tier-${tier}`} className="meta-mono mb-4 text-ink/60">
              {label}
            </h2>
            <EditorialRule variant="accent" />
            <ul className="mt-10 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
              {group.map((m) => (
                <li key={m.id}>
                  <PortraitFrame className="border border-[#E2E8F0] bg-white">
                    {m.photo_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={m.photo_url} alt={m.name} />
                    ) : (
                      <div
                        aria-label={`${m.name}, photo not available`}
                        className="flex items-center justify-center bg-[#F9F8F6] font-serif text-5xl text-primary/40"
                      >
                        {initials(m.name)}
                      </div>
                    )}
                  </PortraitFrame>
                  <p className="meta-mono mt-4 text-ink/60">{m.title}</p>
                  <h3 className="mt-1 font-serif text-2xl font-bold">{m.name}</h3>
                  {m.grade && <p className="meta-mono mt-1 text-ink/50">Grade {m.grade}</p>}
                  {m.bio && <p className="mt-3 text-sm leading-relaxed text-ink/75">{m.bio}</p>}
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      {members.length === 0 && (
        <div className="mt-8">
          <ComingSoonState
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
    <main className="mx-auto w-full max-w-7xl flex-1 px-5 py-14 md:px-8 md:py-20">
      <p className="meta-mono mb-4 text-ink/60">The people</p>
      <MaskedHeading
        as="h1"
        lines={["Secretariat"]}
        className="font-serif text-5xl font-bold text-primary md:text-6xl"
      />
      <p className="mt-6 max-w-2xl text-lg leading-relaxed text-ink/80">
        Students who plan the conferences, train the delegates and run the society.
      </p>
      <Suspense fallback={<div className="mt-16 min-h-[50vh]" aria-busy="true" />}>
        <SecretariatGrid />
      </Suspense>
    </main>
  );
}
