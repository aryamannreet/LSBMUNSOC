"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { LiveDot } from "@/components/hub/LiveDot";
import type { CommitteeKind, CommitteeLiveStatus } from "@/types/database";

export interface DirectoryCommittee {
  id: string;
  href: string;
  name: string;
  abbreviation: string | null;
  kind: CommitteeKind;
  agenda: string | null;
  live_status: CommitteeLiveStatus;
}

const KIND_LABEL: Record<CommitteeKind, string> = {
  general: "General",
  crisis: "Crisis",
  press: "Press",
  bench: "Bench",
};

const STATUS_LABEL: Record<CommitteeLiveStatus, string> = {
  upcoming: "Upcoming",
  in_session: "In session",
  recess: "Recess",
  closed: "Closed",
};

interface Props {
  committees: DirectoryCommittee[];
  /** Tailwind grid classes (from the block layout) or list styling. */
  containerClass: string;
  showAgenda: boolean;
  noun: string;
}

export function CommitteesDirectory({ committees, containerClass, showAgenda, noun }: Props) {
  const [kind, setKind] = useState<CommitteeKind | "all">("all");
  const [query, setQuery] = useState("");

  const kinds = useMemo(
    () => Array.from(new Set(committees.map((c) => c.kind))),
    [committees],
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return committees.filter((c) => {
      if (kind !== "all" && c.kind !== kind) return false;
      if (!q) return true;
      return [c.name, c.abbreviation, c.agenda].some((v) => v?.toLowerCase().includes(q));
    });
  }, [committees, kind, query]);

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        {kinds.length > 1 ? (
          <div role="group" aria-label={`Filter ${noun} by type`} className="flex flex-wrap gap-2">
            {(["all", ...kinds] as const).map((k) => {
              const active = kind === k;
              return (
                <button
                  key={k}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setKind(k)}
                  className="meta-mono rounded-sm border px-3 py-2 transition-colors duration-200"
                  style={
                    active
                      ? {
                          background: "var(--theme-primary)",
                          borderColor: "var(--theme-primary)",
                          color: "#FFFFFF",
                        }
                      : { borderColor: "var(--theme-border)", background: "var(--theme-card)" }
                  }
                >
                  {k === "all" ? "All" : KIND_LABEL[k]}
                </button>
              );
            })}
          </div>
        ) : (
          <span />
        )}
        <label className="relative block md:w-72">
          <span className="sr-only">Search {noun}</span>
          <Search
            size={16}
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink/50"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${noun}`}
            className="surface-card w-full py-2.5 pl-9 pr-3 text-sm outline-none focus-visible:border-[var(--theme-primary)]"
          />
        </label>
      </div>

      {visible.length === 0 ? (
        <p className="surface-card meta-mono px-6 py-10 text-center text-ink/60" role="status">
          No {noun} match your filters
        </p>
      ) : (
        <ul className={containerClass}>
          {visible.map((c) => (
            <li key={c.id}>
              <Link
                href={c.href}
                className="surface-card group flex h-full flex-col p-6 transition-colors duration-200 hover:border-[var(--theme-primary)]"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="meta-mono text-ink/60">
                    {KIND_LABEL[c.kind]}
                    {c.abbreviation ? ` · ${c.abbreviation}` : ""}
                  </span>
                  {c.live_status === "in_session" ? (
                    <LiveDot label={STATUS_LABEL[c.live_status]} />
                  ) : (
                    c.live_status !== "upcoming" && (
                      <span className="meta-mono text-ink/50">{STATUS_LABEL[c.live_status]}</span>
                    )
                  )}
                </div>
                <h3 className="mt-4 font-serif text-2xl font-normal leading-tight text-primary underline decoration-transparent decoration-2 underline-offset-4 transition-colors duration-200 group-hover:decoration-[var(--theme-accent)]">
                  {c.name}
                </h3>
                {showAgenda && c.agenda && (
                  <p className="mt-3 text-sm leading-relaxed text-ink/75">
                    <span className="meta-mono mr-2 text-ink/50">Agenda</span>
                    {c.agenda}
                  </p>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
