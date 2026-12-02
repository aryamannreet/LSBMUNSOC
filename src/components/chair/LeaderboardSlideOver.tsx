"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { decodeYield, downloadCsv, formatClock, YIELD_LABEL } from "@/lib/chair";
import { createClient } from "@/lib/supabase/client";
import type { SpeechLog } from "@/types/database";
import { Btn } from "./ui";

const EASE = [0.16, 1, 0.3, 1] as const;

interface Props {
  open: boolean;
  onClose: () => void;
  committeeId: string;
  committeeName: string;
  /** Bumped by the console after each logged speech to refetch. */
  refreshKey: number;
}

interface Row {
  name: string;
  speeches: number;
  seconds: number;
}

type LogRow = Pick<SpeechLog, "id" | "session_id" | "speaker_name" | "kind" | "duration_seconds" | "notes" | "created_at">;

export function LeaderboardSlideOver({ open, onClose, committeeId, committeeName, refreshKey }: Props) {
  const reduce = useReducedMotion();
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const supabase = createClient();
    (async () => {
      setLoading(true);
      setError(null);
      const { data: sessions, error: sErr } = await supabase
        .from("chairing_sessions")
        .select("id")
        .eq("committee_id", committeeId);
      if (sErr) {
        if (!cancelled) {
          setError(sErr.message);
          setLoading(false);
        }
        return;
      }
      const ids = (sessions ?? []).map((s) => s.id);
      if (ids.length === 0) {
        if (!cancelled) {
          setLogs([]);
          setLoading(false);
        }
        return;
      }
      const { data, error: lErr } = await supabase
        .from("speech_logs")
        .select("id, session_id, speaker_name, kind, duration_seconds, notes, created_at")
        .in("session_id", ids)
        .order("created_at", { ascending: false })
        .limit(1000);
      if (cancelled) return;
      if (lErr) setError(lErr.message);
      else setLogs((data ?? []) as LogRow[]);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [open, committeeId, refreshKey]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const leaderboard = useMemo<Row[]>(() => {
    const map = new Map<string, Row>();
    for (const l of logs) {
      const r = map.get(l.speaker_name) ?? { name: l.speaker_name, speeches: 0, seconds: 0 };
      r.speeches += 1;
      r.seconds += l.duration_seconds ?? 0;
      map.set(l.speaker_name, r);
    }
    return [...map.values()].sort((a, b) => b.speeches - a.speeches || b.seconds - a.seconds);
  }, [logs]);

  const exportCsv = () => {
    downloadCsv(`${committeeName.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-speaker-history.csv`, [
      ["Delegation", "Total speeches", "Total speaking time (s)", "Total speaking time"],
      ...leaderboard.map((r) => [r.name, r.speeches, r.seconds, formatClock(r.seconds)]),
      [],
      ["Speech log"],
      ["Time (UTC)", "Delegation", "List type", "Duration (s)", "Yield"],
      ...logs.map((l) => [
        l.created_at,
        l.speaker_name,
        l.kind,
        l.duration_seconds ?? 0,
        YIELD_LABEL[decodeYield(l.notes)],
      ]),
    ]);
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="scrim"
            className="fixed inset-0 z-40 bg-ink/30"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.25, ease: EASE }}
            onClick={onClose}
            aria-hidden="true"
          />
          <motion.aside
            key="panel"
            role="dialog"
            aria-modal="true"
            aria-label="Speaker history and participation leaderboard"
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-lg flex-col border-l-hairline bg-canvas"
            initial={{ x: reduce ? 0 : "100%", opacity: reduce ? 0 : 1 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: reduce ? 0 : "100%", opacity: reduce ? 0 : 1 }}
            transition={{ duration: reduce ? 0 : 0.4, ease: EASE }}
          >
            <header className="flex items-start justify-between gap-3 border-b-hairline bg-white px-5 py-4">
              <div>
                <p className="meta-mono text-ink/60">{committeeName}</p>
                <h2 className="font-serif text-2xl font-bold text-primary">Speaker history</h2>
              </div>
              <div className="flex gap-2">
                <Btn onClick={exportCsv} disabled={logs.length === 0}>
                  Export CSV
                </Btn>
                <Btn variant="ghost" onClick={onClose} autoFocus>
                  Close
                </Btn>
              </div>
            </header>

            <div className="flex-1 overflow-y-auto px-5 py-4">
              {error && (
                <p role="alert" className="mb-3 border-hairline bg-white p-3 text-sm text-ink">
                  {error}
                </p>
              )}
              {loading ? (
                <p className="text-sm text-ink/60" aria-busy="true">Loading…</p>
              ) : logs.length === 0 ? (
                <p className="text-sm text-ink/70">No speeches have been logged yet.</p>
              ) : (
                <>
                  <h3 className="meta-mono mb-2 text-ink/60">Participation leaderboard</h3>
                  <table className="w-full border-hairline bg-white text-left text-sm">
                    <thead>
                      <tr className="meta-mono border-b-hairline text-ink/60">
                        <th scope="col" className="px-3 py-2 font-normal">#</th>
                        <th scope="col" className="px-3 py-2 font-normal">Delegation</th>
                        <th scope="col" className="px-3 py-2 text-right font-normal">Speeches</th>
                        <th scope="col" className="px-3 py-2 text-right font-normal">Time</th>
                      </tr>
                    </thead>
                    <tbody className="tabular-nums">
                      {leaderboard.map((r, i) => (
                        <tr key={r.name} className="border-b-hairline last:border-b-0">
                          <td className="meta-mono px-3 py-2 text-ink/50">{i + 1}</td>
                          <th scope="row" className="px-3 py-2 font-medium">{r.name}</th>
                          <td className="px-3 py-2 text-right font-mono">{r.speeches}</td>
                          <td className="px-3 py-2 text-right font-mono">{formatClock(r.seconds)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  <h3 className="meta-mono mb-2 mt-6 text-ink/60">Recent speeches</h3>
                  <ul className="divide-y divide-hairline border-hairline bg-white">
                    {logs.slice(0, 50).map((l) => {
                      const y = decodeYield(l.notes);
                      return (
                        <li key={l.id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                          <span className="min-w-0 truncate font-medium">{l.speaker_name}</span>
                          <span className="meta-mono shrink-0 text-ink/60">
                            {l.kind === "moderated_caucus" ? "Mod" : "GSL"} ·{" "}
                            {formatClock(l.duration_seconds ?? 0)}
                            {y !== "none" && ` · yield ${YIELD_LABEL[y]}`}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
