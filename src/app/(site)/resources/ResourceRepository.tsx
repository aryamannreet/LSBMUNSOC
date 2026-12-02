"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Search } from "lucide-react";
import { EditorialRule } from "@/components/motion/EditorialMotion";
import { formatDate } from "@/lib/format";
import type { ResourceCategory } from "@/types/database";

const EASE = [0.16, 1, 0.3, 1] as const;

export interface RepoResource {
  id: string;
  title: string;
  description: string | null;
  category: ResourceCategory;
  file_url: string;
  updated_at: string;
  doc_code: string;
}

type Filter = "all" | ResourceCategory;

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "rules_of_procedure", label: "Rules of Procedure" },
  { value: "moot_memorial_guide", label: "Moot Court Memorial Guides" },
  { value: "position_paper", label: "Position Papers" },
  { value: "background_guide", label: "Background Guides" },
];

const CATEGORY_LABEL: Record<ResourceCategory, string> = {
  rules_of_procedure: "Rules of Procedure",
  moot_memorial_guide: "Moot Court Memorial Guide",
  position_paper: "Position Paper",
  background_guide: "Background Guide",
  handbook: "Handbook",
  form: "Form",
  other: "Other",
};

export function ResourceRepository({ resources }: { resources: RepoResource[] }) {
  const reduce = useReducedMotion() ?? false;
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return resources.filter((r) => {
      if (filter !== "all" && r.category !== filter) return false;
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.doc_code.toLowerCase().includes(q) ||
        (r.description ?? "").toLowerCase().includes(q)
      );
    });
  }, [resources, query, filter]);

  return (
    <div className="mt-12">
      <label className="relative block">
        <span className="sr-only">Search documents</span>
        <Search
          size={18}
          aria-hidden="true"
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink/50"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by title, code or description"
          className="w-full border border-[#E2E8F0] bg-white py-3 pl-11 pr-4 text-sm text-ink outline-none transition-colors duration-200 placeholder:text-ink/40 focus:border-primary"
        />
      </label>

      <div role="tablist" aria-label="Category" className="mt-4 flex flex-wrap gap-x-6 border-b border-[#E2E8F0]">
        {FILTERS.map((f) => {
          const active = f.value === filter;
          return (
            <button
              key={f.value}
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => setFilter(f.value)}
              className={`relative py-3 text-sm font-medium transition-colors duration-200 ${
                active ? "text-primary" : "text-ink/60 hover:text-ink"
              }`}
            >
              {f.label}
              {active && (
                <motion.span
                  layoutId="resource-tab"
                  className="absolute inset-x-0 bottom-0 h-0.5 bg-primary"
                  transition={{ duration: reduce ? 0 : 0.4, ease: EASE }}
                />
              )}
            </button>
          );
        })}
      </div>

      <ul className="mt-2" aria-live="polite">
        <AnimatePresence mode="popLayout" initial={false}>
          {visible.map((r) => (
            <motion.li
              key={r.id}
              layout
              initial={{ opacity: 0, y: reduce ? 0 : 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduce ? 0.15 : 0.4, ease: EASE }}
            >
              <a
                href={r.file_url}
                target="_blank"
                rel="noopener noreferrer"
                className="group grid gap-2 py-6 md:grid-cols-12 md:items-baseline md:gap-8"
              >
                <span className="meta-mono text-ink/60 md:col-span-2">{r.doc_code}</span>
                <span className="md:col-span-6">
                  <span className="block font-serif text-xl font-bold text-primary">{r.title}</span>
                  {r.description && (
                    <span className="mt-1 block text-sm text-ink/70">{r.description}</span>
                  )}
                </span>
                <span className="meta-mono text-ink/50 md:col-span-2">
                  {CATEGORY_LABEL[r.category]}
                  <span className="mt-1 block">Updated {formatDate(r.updated_at)}</span>
                </span>
                <span className="flex items-center gap-1 text-sm font-semibold text-primary md:col-span-2 md:justify-end">
                  Download
                  <ArrowUpRight
                    size={16}
                    aria-hidden="true"
                    className="transition-transform duration-200 group-hover:translate-x-[3px] group-hover:-translate-y-[3px]"
                  />
                </span>
              </a>
              <EditorialRule />
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>

      {visible.length === 0 && (
        <p className="py-16 text-center text-sm text-ink/60">No documents match your search.</p>
      )}
    </div>
  );
}
