"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { MapPin } from "lucide-react";

const EASE = [0.16, 1, 0.3, 1] as const;

export interface TimelineEntry {
  time: string;
  title: string;
  description?: string;
  location?: string;
}

export interface TimelineDay {
  key: string;
  label: string;
  sublabel?: string;
  entries: TimelineEntry[];
}

interface Props {
  days: TimelineDay[];
  /** Entries render as a vertical list, or as cards in the given grid classes. */
  gridClass: string | null;
}

export function TimelineTabs({ days, gridClass }: Props) {
  const reduce = useReducedMotion() ?? false;
  const baseId = useId();
  const [active, setActive] = useState(0);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const current = days[Math.min(active, days.length - 1)];

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const last = days.length - 1;
    let next = active;
    if (e.key === "ArrowRight") next = active === last ? 0 : active + 1;
    else if (e.key === "ArrowLeft") next = active === 0 ? last : active - 1;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = last;
    else return;
    e.preventDefault();
    setActive(next);
    tabRefs.current[next]?.focus();
  }

  return (
    <div>
      {days.length > 1 && (
        <div
          role="tablist"
          aria-label="Schedule days"
          onKeyDown={onKeyDown}
          className="mb-8 flex gap-1 overflow-x-auto border-b-hairline"
        >
          {days.map((d, i) => {
            const selected = i === active;
            return (
              <button
                key={d.key}
                ref={(el) => {
                  tabRefs.current[i] = el;
                }}
                role="tab"
                id={`${baseId}-tab-${i}`}
                aria-selected={selected}
                aria-controls={`${baseId}-panel`}
                tabIndex={selected ? 0 : -1}
                type="button"
                onClick={() => setActive(i)}
                className="relative shrink-0 px-5 py-3 text-left transition-colors duration-200"
                style={{ color: selected ? "var(--theme-primary)" : undefined }}
              >
                <span className="block text-sm font-semibold">{d.label}</span>
                {d.sublabel && <span className="meta-mono block text-ink/60">{d.sublabel}</span>}
                {selected && (
                  <motion.span
                    layoutId={`${baseId}-underline`}
                    className="absolute inset-x-0 bottom-[-1px] h-0.5"
                    style={{ background: "var(--theme-primary)" }}
                    transition={{ duration: reduce ? 0 : 0.4, ease: EASE }}
                  />
                )}
              </button>
            );
          })}
        </div>
      )}

      <div
        role="tabpanel"
        id={`${baseId}-panel`}
        aria-labelledby={days.length > 1 ? `${baseId}-tab-${active}` : undefined}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.ol
            key={current.key}
            className={gridClass ?? "border-l-hairline"}
            initial={{ opacity: 0, y: reduce ? 0 : 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.3, ease: EASE }}
          >
            {current.entries.map((entry, i) =>
              gridClass ? (
                <li key={`${entry.time}-${i}`} className="surface-card p-5">
                  <EntryBody entry={entry} stacked />
                </li>
              ) : (
                <li key={`${entry.time}-${i}`} className="relative pb-8 pl-8 last:pb-0">
                  <span
                    aria-hidden="true"
                    className="absolute -left-[5px] top-1.5 h-2.5 w-2.5"
                    style={{ background: "var(--theme-primary)" }}
                  />
                  <EntryBody entry={entry} />
                </li>
              ),
            )}
          </motion.ol>
        </AnimatePresence>
      </div>
    </div>
  );
}

function EntryBody({ entry, stacked = false }: { entry: TimelineEntry; stacked?: boolean }) {
  return (
    <div className={stacked ? "" : "md:grid md:grid-cols-[120px_1fr] md:gap-6"}>
      <p className="meta-mono text-ink/60">{entry.time}</p>
      <div className={stacked ? "mt-3" : "mt-1 md:mt-0"}>
        <h3 className="font-serif text-xl font-normal leading-snug text-ink">{entry.title}</h3>
        {entry.description && (
          <p className="mt-2 text-sm leading-relaxed text-ink/75">{entry.description}</p>
        )}
        {entry.location && (
          <p className="meta-mono mt-3 inline-flex items-center gap-1.5 text-ink/60">
            <MapPin size={12} aria-hidden="true" />
            {entry.location}
          </p>
        )}
      </div>
    </div>
  );
}
