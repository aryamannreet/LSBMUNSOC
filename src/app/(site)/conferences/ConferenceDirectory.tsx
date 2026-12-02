"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, X } from "lucide-react";
import { EditorialRule } from "@/components/motion/EditorialMotion";
import { LiveDot } from "@/components/hub/LiveDot";
import { EVENT_TYPE_LABEL, formatDateRange } from "@/lib/format";
import type { EventType } from "@/types/database";

const EASE = [0.16, 1, 0.3, 1] as const;

export interface DirectoryEvent {
  id: string;
  slug: string;
  name: string;
  type: EventType;
  tagline: string | null;
  description: string | null;
  start_date: string | null;
  end_date: string | null;
  venue: string | null;
  registration_open: boolean;
  is_external: boolean;
  external_url: string | null;
  archived: boolean;
}

type TypeFilter = "all" | EventType;
type TimeFilter = "upcoming" | "archive";

const TYPE_TABS: { value: TypeFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "mun", label: "MUN" },
  { value: "moot_court", label: "Moot Court" },
  { value: "intra_mun", label: "Intra-MUN" },
];

const TIME_TABS: { value: TimeFilter; label: string }[] = [
  { value: "upcoming", label: "Upcoming" },
  { value: "archive", label: "Archive" },
];

function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  layoutId,
  label,
}: {
  tabs: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  layoutId: string;
  label: string;
}) {
  const reduce = useReducedMotion() ?? false;
  return (
    <div role="tablist" aria-label={label} className="flex flex-wrap gap-x-6">
      {tabs.map((tab) => {
        const active = tab.value === value;
        return (
          <button
            key={tab.value}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(tab.value)}
            className={`relative py-3 text-sm font-medium transition-colors duration-200 ${
              active ? "text-[#EEF5FC]" : "text-[#9CC5F0] hover:text-[#EEF5FC]"
            }`}
          >
            {tab.label}
            {active && (
              <motion.span
                layoutId={layoutId}
                className="absolute inset-x-0 bottom-0 h-0.5 bg-[#88C64B]"
                transition={{ duration: reduce ? 0 : 0.4, ease: EASE }}
              />
            )}
          </button>
        );
      })}
    </div>
  );
}

export function ConferenceDirectory({ events }: { events: DirectoryEvent[] }) {
  const reduce = useReducedMotion() ?? false;
  const [type, setType] = useState<TypeFilter>("all");
  const [time, setTime] = useState<TimeFilter>("upcoming");
  const [selected, setSelected] = useState<DirectoryEvent | null>(null);

  const visible = useMemo(() => {
    const list = events.filter(
      (e) => (type === "all" || e.type === type) && e.archived === (time === "archive"),
    );
    // Upcoming reads soonest-first; archive reads most-recent-first.
    return list.sort((a, b) => {
      const d = (a.start_date ?? "").localeCompare(b.start_date ?? "");
      return time === "upcoming" ? d : -d;
    });
  }, [events, type, time]);

  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSelected(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected]);

  return (
    <div>
      <div className="flex flex-col gap-2 border-b border-[#255A91] md:flex-row md:items-end md:justify-between">
        <Tabs tabs={TYPE_TABS} value={type} onChange={setType} layoutId="tab-type" label="Event type" />
        <Tabs tabs={TIME_TABS} value={time} onChange={setTime} layoutId="tab-time" label="Timeline" />
      </div>

      <motion.ul layout className="mt-2" aria-live="polite">
        <AnimatePresence mode="popLayout" initial={false}>
          {visible.map((event) => (
            <motion.li
              key={event.id}
              layout
              initial={{ opacity: 0, y: reduce ? 0 : 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduce ? 0.15 : 0.45, ease: EASE }}
            >
              <EventRow event={event} onOpen={() => setSelected(event)} />
              <EditorialRule tone="dark" />
            </motion.li>
          ))}
        </AnimatePresence>
      </motion.ul>

      {visible.length === 0 && (
        <p className="py-16 text-center text-sm text-[#9CC5F0]">
          No {time === "archive" ? "archived" : "upcoming"} events match this filter yet.
        </p>
      )}

      <AnimatePresence>
        {selected && (
          <>
            <motion.div
              key="scrim"
              className="fixed inset-0 z-[60] bg-[#041224]/70"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduce ? 0 : 0.2, ease: EASE }}
              onClick={() => setSelected(null)}
            />
            <motion.aside
              key="drawer"
              role="dialog"
              aria-modal="true"
              aria-label={selected.name}
              className="fixed inset-y-0 right-0 z-[70] flex w-full max-w-md flex-col overflow-y-auto border-l border-[#255A91] bg-[#0B335E] p-8 text-[#E8F1FA]"
              initial={{ x: reduce ? 0 : "100%", opacity: reduce ? 0 : 1 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: reduce ? 0 : "100%", opacity: reduce ? 0 : 1 }}
              transition={{ duration: reduce ? 0.15 : 0.5, ease: EASE }}
            >
              <div className="flex items-center justify-between">
                <span className="meta-mono text-[#9CC5F0]">
                  Delegation trip &middot; {EVENT_TYPE_LABEL[selected.type]}
                </span>
                <button
                  type="button"
                  aria-label="Close details"
                  className="-mr-2 p-2 text-[#EEF5FC]"
                  onClick={() => setSelected(null)}
                >
                  <X size={20} />
                </button>
              </div>
              <div className="my-5 h-0.5 w-16 bg-[#88C64B]" />
              <h2 className="font-serif text-3xl font-normal text-[#EEF5FC]">{selected.name}</h2>
              {selected.tagline && (
                <p className="mt-2 font-serif text-lg italic text-[#B8D8F8]">{selected.tagline}</p>
              )}
              {selected.description && (
                <p className="mt-4 text-sm leading-relaxed text-[#C6DEF5]">{selected.description}</p>
              )}
              <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-white/15 pt-5">
                <div>
                  <dt className="meta-mono text-[#9CC5F0]">Dates</dt>
                  <dd className="mt-1 text-sm font-medium text-[#EEF5FC]">
                    {formatDateRange(selected.start_date, selected.end_date)}
                  </dd>
                </div>
                <div>
                  <dt className="meta-mono text-[#9CC5F0]">Venue</dt>
                  <dd className="mt-1 text-sm font-medium text-[#EEF5FC]">{selected.venue ?? "To be announced"}</dd>
                </div>
              </dl>
              {selected.external_url ? (
                <a
                  href={selected.external_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group mt-8 inline-flex items-center justify-center gap-2 rounded-sm bg-[#EEF5FC] px-6 py-3 text-sm font-semibold text-[#092C52] transition-colors duration-200 hover:bg-[#D5E7FA]"
                >
                  Register on the organizer&apos;s site
                  <ArrowUpRight
                    size={16}
                    className="transition-transform duration-200 group-hover:translate-x-[3px] group-hover:-translate-y-[3px]"
                  />
                </a>
              ) : (
                <p className="mt-8 text-sm text-[#9CC5F0]">
                  External registration link not published yet.
                </p>
              )}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

function EventRow({ event, onOpen }: { event: DirectoryEvent; onOpen: () => void }) {
  const body = (
    <div className="-mx-3 grid gap-3 px-3 py-8 transition-colors duration-300 group-hover:bg-white/[0.035] md:grid-cols-12 md:items-baseline md:gap-8">
      <div className="md:col-span-3">
        <p className="meta-mono text-[#9CC5F0]">{formatDateRange(event.start_date, event.end_date)}</p>
        <p className="meta-mono mt-2 text-[#9CC5F0]/80">{EVENT_TYPE_LABEL[event.type]}</p>
      </div>
      <div className="md:col-span-7">
        <h3 className="font-serif text-2xl font-normal text-[#EEF5FC] md:text-3xl">{event.name}</h3>
        {event.tagline && <p className="mt-2 text-sm text-[#C6DEF5]">{event.tagline}</p>}
        <p className="meta-mono mt-3 text-[#9CC5F0]/80">
          {event.is_external ? "External delegation" : "Hosted by Legacy"}
          {event.venue ? ` · ${event.venue}` : ""}
        </p>
      </div>
      <div className="flex items-center justify-between gap-3 md:col-span-2 md:justify-end">
        {event.registration_open && !event.archived && <LiveDot label="Open" tone="dark" />}
        <ArrowUpRight
          size={20}
          className="text-[#EEF5FC] transition-transform duration-200 group-hover:translate-x-[3px] group-hover:-translate-y-[3px]"
          aria-hidden="true"
        />
      </div>
    </div>
  );

  if (event.is_external) {
    return (
      <button
        type="button"
        onClick={onOpen}
        className="group block w-full text-left"
        aria-haspopup="dialog"
      >
        {body}
      </button>
    );
  }
  return (
    <Link href={`/events/${event.slug}`} className="group block">
      {body}
    </Link>
  );
}
