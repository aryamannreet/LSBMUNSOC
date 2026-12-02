import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, FileText, ShieldAlert } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { EVENT_TYPE_LABEL, formatDateRange } from "@/lib/format";
import MaskedHeading from "@/components/motion/EditorialMotion";
import { ApplyShell } from "@/components/events/apply/ApplyShell";
import type { Event } from "@/types/database";

export const metadata: Metadata = {
  title: "Early Bird Application | Legacy MUN Society",
  description: "Secure an early bird spot for our flagship conferences. Submit your application here.",
};

interface EarlyBirdFormProps {
  slug: string;
  event: Event;
}

function EarlyBirdForm({ slug, event }: EarlyBirdFormProps) {
  const supabase = createClient();
  const today = new Date().toISOString().slice(0, 10);
  const isEarlyBird = event.start_date <= today && (event.end_date === null || event.end_date > today);

  return (
    <form className="mx-auto w-full max-w-xl px-5 py-16 md:px-8">
      <div role="alert" aria-live="polite" className="mb-6 rounded border bg-green-50 p-4 text-sm text-green-900">
        <p>
          <span role="img" aria-label="rocket">🚀</span> <strong>Early bird registration:</strong> Save money by applying now. The deadline is midnight on {event.start_date}.
        </p>
      </div>

      <section className="mb-8 border-y border-[#E2E8F0] py-6">
        <h2 className="font-serif text-3xl font-bold text-primary">
          Legacy School Bangalore &middot; Bengaluru, India
        </h2>
        <p className="mt-2">{event.tagline}</p>
      </section>

      <ApplyShell eventId={event.id} mode="eb" />

      <nav aria-label="Breadcrumb" className="py-10">
        <ul role="list" className="flex items-center gap-3 text-sm text-ink/60">
          <li><Link href="/" className="hover:text-primary">Home</Link></li>
          <li>/</li>
          <li><Link href="/conferences">Conferences</Link></li>
          <li>/</li>
          <li aria-current="page" className="font-semibold text-primary">{event.name}</li>
        </ul>
      </nav>

      <footer className="pb-10">
        {isEarlyBird ? (
          <Link
            href={`/events/${event.slug}`}
            className="group flex items-center gap-2 border border-primary bg-primary px-5 py-3 text-sm font-semibold text-white transition-opacity duration-200 hover:opacity-90"
          >
            View details on the microsite
            <ArrowUpRight size={16} className="transition-transform duration-200 group-hover:translate-x-[3px] group-hover:-translate-y-[3px]" />
          </Link>
        ) : (
          <div role="status" aria-live="polite" className="mb-4 rounded border border-primary bg-primary px-5 py-3 text-sm font-semibold text-white">
            Registration closed for early bird. Check the microsite for regular pricing and dates.
          </div>
        )}

        <p className="mt-8 max-w-xl text-sm leading-relaxed text-ink/60">
          Early bird registration ensures your spot is reserved. After midnight on {event.start_date}, regular pricing applies and spots may fill up.
        </p>

        <hr className="mt-10 border-[#E2E8F0]" />

        <div role="contentinfo" aria-label="Site footer" className="mt-10 text-center text-sm text-ink/40">
          <span>&copy; {new Date().getFullYear()} Legacy School Bangalore &middot; Built with Next.js</span>
        </div>
      </footer>
    </form>
  );
}

async function fetchEvent(slug: string): Promise<Event | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("events").select("*").eq("slug", slug).single();
  return data ?? null;
}

export default async function EarlyBirdPage({ params }: { params: { slug: string } }) {
  const event = await fetchEvent(params.slug);
  if (!event) {
    return (
      <main className="mx-auto w-full max-w-7xl flex-1 px-5 py-14 md:px-8 md:py-20">
        <div role="alert" aria-live="assertive" className="rounded border bg-red-50 p-6 text-red-900">
          <p>Event not found.</p>
        </div>
      </main>
    );
  }

  return (
    <Suspense fallback={<div className="min-h-[70vh]" aria-busy="true" />}>
      <EarlyBirdForm slug={params.slug} event={event} />
    </Suspense>
  );
}
