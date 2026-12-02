"use client";

import { useId, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Plus } from "lucide-react";

const EASE = [0.16, 1, 0.3, 1] as const;

export interface FaqEntry {
  question: string;
  /** Pre-rendered on the server. */
  answer: ReactNode;
}

interface Props {
  items: FaqEntry[];
  /** Column classes for wider layouts; empty for a single column. */
  columnsClass: string;
}

export function FaqAccordion({ items, columnsClass }: Props) {
  const reduce = useReducedMotion() ?? false;
  const baseId = useId();
  const [open, setOpen] = useState<number | null>(null);

  return (
    <div className={`${columnsClass} ${columnsClass ? "" : "max-w-3xl"}`}>
      {items.map((item, i) => {
        const isOpen = open === i;
        const panelId = `${baseId}-panel-${i}`;
        return (
          <div key={`${item.question}-${i}`} className="break-inside-avoid border-b-hairline">
            <h3>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpen(isOpen ? null : i)}
                className="flex w-full items-start justify-between gap-6 py-5 text-left"
              >
                <span
                  className="font-serif text-xl font-normal leading-snug transition-colors duration-200"
                  style={{ color: isOpen ? "var(--theme-primary)" : undefined }}
                >
                  {item.question}
                </span>
                <motion.span
                  aria-hidden="true"
                  className="mt-1 shrink-0"
                  animate={{ rotate: isOpen ? 45 : 0 }}
                  transition={{ duration: reduce ? 0 : 0.3, ease: EASE }}
                >
                  <Plus size={20} />
                </motion.span>
              </button>
            </h3>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  id={panelId}
                  role="region"
                  key="panel"
                  className="overflow-hidden"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: reduce ? 0 : 0.35, ease: EASE }}
                >
                  <div className="pb-6 text-base leading-relaxed text-ink/80">{item.answer}</div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
