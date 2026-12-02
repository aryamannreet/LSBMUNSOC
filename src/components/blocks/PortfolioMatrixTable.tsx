"use client";

import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { CommitteePortfolio, PortfolioAllocation } from "@/types/database";

export interface MatrixCommittee {
  id: string;
  name: string;
  abbreviation: string | null;
  sort_order: number;
  portfolios: PortfolioAllocation[];
}

interface Props {
  eventId: string;
  /** Restrict to one committee; null shows every committee in the event. */
  committeeId: string | null;
  showStatus: boolean;
  initial: MatrixCommittee[];
}

type StatusFilter = "all" | "available" | "allotted";

function toMatrix(row: CommitteePortfolio): MatrixCommittee {
  return {
    id: row.id,
    name: row.name,
    abbreviation: row.abbreviation,
    sort_order: row.sort_order,
    portfolios: Array.isArray(row.portfolios) ? row.portfolios : [],
  };
}

/** Only `open` portfolios are available; allocated and confirmed both read as allotted. */
const isAvailable = (p: PortfolioAllocation) => p.status === "open";

export function PortfolioMatrixTable({ eventId, committeeId, showStatus, initial }: Props) {
  const [committees, setCommittees] = useState(initial);
  const [live, setLive] = useState(false);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");

  // Realtime: committee_portfolios changes arrive as whole rows.
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`portfolio-matrix-${eventId}-${committeeId ?? "all"}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "committee_portfolios",
          filter: `event_id=eq.${eventId}`,
        },
        (payload) => {
          if (payload.eventType === "DELETE") {
            const oldId = (payload.old as { id?: string }).id;
            setCommittees((prev) => prev.filter((c) => c.id !== oldId));
            return;
          }
          const row = payload.new as CommitteePortfolio;
          if (committeeId && row.id !== committeeId) return;
          const next = toMatrix(row);
          setCommittees((prev) => {
            const exists = prev.some((c) => c.id === next.id);
            const merged = exists ? prev.map((c) => (c.id === next.id ? next : c)) : [...prev, next];
            return merged.sort((a, b) => a.sort_order - b.sort_order);
          });
        },
      )
      .subscribe((s) => setLive(s === "SUBSCRIBED"));

    return () => {
      setLive(false);
      void supabase.removeChannel(channel);
    };
  }, [eventId, committeeId]);

  const showCommittee = committeeId === null && committees.length > 1;

  const rows = useMemo(
    () =>
      committees.flatMap((c) =>
        c.portfolios.map((p, i) => ({
          key: `${c.id}-${i}-${p.name}`,
          committee: c.abbreviation ?? c.name,
          name: p.name,
          available: isAvailable(p),
        })),
      ),
    [committees],
  );

  const counts = useMemo(() => {
    const available = rows.filter((r) => r.available).length;
    return { available, allotted: rows.length - available };
  }, [rows]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (showStatus && status === "available" && !r.available) return false;
      if (showStatus && status === "allotted" && r.available) return false;
      return !q || r.name.toLowerCase().includes(q) || r.committee.toLowerCase().includes(q);
    });
  }, [rows, query, status, showStatus]);

  const filters: { id: StatusFilter; label: string }[] = [
    { id: "all", label: `All ${rows.length}` },
    { id: "available", label: `Available ${counts.available}` },
    { id: "allotted", label: `Allotted ${counts.allotted}` },
  ];

  return (
    <div>
      <div className="mb-4 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {showStatus &&
            filters.map((f) => {
              const active = status === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setStatus(f.id)}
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
                  {f.label}
                </button>
              );
            })}
          {live && (
            <span className="meta-mono ml-1 inline-flex items-center gap-2 text-ink/60">
              <span className="relative flex h-2 w-2" aria-hidden="true">
                <span className="absolute inline-flex h-full w-full rounded-full bg-accent opacity-60 motion-safe:animate-ping" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
              </span>
              Live
            </span>
          )}
        </div>
        <label className="relative block md:w-72">
          <span className="sr-only">Search portfolios</span>
          <Search
            size={16}
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink/50"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search portfolios"
            className="surface-card w-full py-2.5 pl-9 pr-3 text-sm outline-none focus-visible:border-[var(--theme-primary)]"
          />
        </label>
      </div>

      <div className="surface-card overflow-x-auto">
        <table className="w-full min-w-[420px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b-hairline">
              <th scope="col" className="meta-mono px-5 py-3 font-normal text-ink/60">
                Portfolio
              </th>
              {showCommittee && (
                <th scope="col" className="meta-mono px-5 py-3 font-normal text-ink/60">
                  Committee
                </th>
              )}
              {showStatus && (
                <th scope="col" className="meta-mono px-5 py-3 font-normal text-ink/60">
                  Status
                </th>
              )}
            </tr>
          </thead>
          <tbody aria-live="polite">
            {visible.length === 0 ? (
              <tr>
                <td
                  colSpan={1 + Number(showCommittee) + Number(showStatus)}
                  className="meta-mono px-5 py-10 text-center text-ink/60"
                >
                  {rows.length === 0 ? "Portfolios to be announced" : "No portfolios match"}
                </td>
              </tr>
            ) : (
              visible.map((r) => (
                <tr key={r.key} className="border-b-hairline last:border-b-0">
                  <td className="px-5 py-3 font-medium text-ink">{r.name}</td>
                  {showCommittee && <td className="meta-mono px-5 py-3 text-ink/70">{r.committee}</td>}
                  {showStatus && (
                    <td className="px-5 py-3">
                      <span className="meta-mono inline-flex items-center gap-2 text-ink">
                        <span
                          aria-hidden="true"
                          className={`h-2 w-2 rounded-full ${r.available ? "bg-accent" : "bg-ink/25"}`}
                        />
                        {r.available ? "Available" : "Allotted"}
                      </span>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
