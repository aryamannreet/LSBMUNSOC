"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";
import { CRISIS_KIND_LABEL } from "@/lib/crisis";
import { createClient } from "@/lib/supabase/client";
import type { CrisisUpdate } from "@/types/database";

const EASE = [0.16, 1, 0.3, 1] as const;
const MAX_ITEMS = 50;

const timeFmt = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "UTC",
});

function sortUpdates(list: CrisisUpdate[]): CrisisUpdate[] {
  return [...list]
    .sort((a, b) => Date.parse(b.published_at) - Date.parse(a.published_at))
    .slice(0, MAX_ITEMS);
}

interface Props {
  committeeId: string;
  /** Public updates rendered on the server, newest first. */
  initial: CrisisUpdate[];
  heading?: string;
}

/**
 * Streams public crisis updates for a committee via Supabase Realtime. RLS on
 * `crisis_updates` only delivers `is_public` rows to anonymous viewers; the
 * filter below is an extra guard for staff viewing the page while signed in.
 */
export function CrisisLiveFeed({ committeeId, initial, heading = "Crisis feed" }: Props) {
  const reduce = useReducedMotion();
  const [updates, setUpdates] = useState<CrisisUpdate[]>(() => sortUpdates(initial));
  const [live, setLive] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`crisis-updates-${committeeId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "crisis_updates",
          filter: `committee_id=eq.${committeeId}`,
        },
        (payload) => {
          if (payload.eventType === "DELETE") {
            const id = (payload.old as Partial<CrisisUpdate>).id;
            if (id) setUpdates((prev) => prev.filter((u) => u.id !== id));
            return;
          }
          const row = payload.new as CrisisUpdate;
          setUpdates((prev) => {
            const rest = prev.filter((u) => u.id !== row.id);
            return row.is_public ? sortUpdates([row, ...rest]) : rest;
          });
        },
      )
      .subscribe((status) => setLive(status === "SUBSCRIBED"));

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [committeeId]);

  return (
    <section aria-labelledby="crisis-feed-heading" className="py-12 md:py-16">
      <div className="mx-auto w-full max-w-4xl px-5 md:px-8">
        <div className="flex items-center justify-between gap-3">
          <h2 id="crisis-feed-heading" className="font-serif text-3xl font-normal text-primary">
            {heading}
          </h2>
          <span className="meta-mono inline-flex items-center gap-2 text-ink">
            <span className="relative flex h-2 w-2" aria-hidden="true">
              {live && (
                <span className="absolute inline-flex h-full w-full rounded-full bg-accent opacity-60 motion-safe:animate-ping" />
              )}
              <span
                className={`relative inline-flex h-2 w-2 rounded-full ${live ? "bg-accent" : "bg-ink/30"}`}
              />
            </span>
            {live ? "Live" : "Connecting"}
          </span>
        </div>
        <div className="accent-rule mt-4 w-12" />

        {updates.length === 0 ? (
          <p className="surface-card meta-mono mt-8 px-6 py-10 text-center text-ink/60">
            No updates have been published yet.
          </p>
        ) : (
          <ol className="mt-8 space-y-4" aria-live="polite">
            <AnimatePresence initial={false}>
              {updates.map((u) => (
                <motion.li
                  key={u.id}
                  layout={!reduce}
                  initial={{ opacity: 0, y: reduce ? 0 : -12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: reduce ? 0 : 0.4, ease: EASE }}
                  className="surface-card p-5"
                  style={
                    u.kind === "breaking_intel"
                      ? { borderLeft: "2px solid var(--theme-accent)" }
                      : undefined
                  }
                >
                  <div className="meta-mono flex flex-wrap items-center gap-3 text-ink/60">
                    <span className={u.kind === "breaking_intel" ? "text-primary" : undefined}>
                      {CRISIS_KIND_LABEL[u.kind] ?? CRISIS_KIND_LABEL.public_briefing}
                    </span>
                    <time dateTime={u.published_at}>{timeFmt.format(new Date(u.published_at))} UTC</time>
                  </div>
                  <h3 className="mt-2 font-serif text-xl font-normal text-ink">{u.title}</h3>
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink/80">{u.body}</p>
                </motion.li>
              ))}
            </AnimatePresence>
          </ol>
        )}
      </div>
    </section>
  );
}
