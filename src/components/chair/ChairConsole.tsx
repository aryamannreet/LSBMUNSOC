"use client";

import { MotionConfig } from "framer-motion";
import { useCallback, useMemo, useState } from "react";
import { encodeYield, type YieldKind } from "@/lib/chair";
import { createClient } from "@/lib/supabase/client";
import { playChime, useCountdown } from "@/lib/useCountdown";
import type {
  AttendanceStatus,
  ChairingSession,
  PortfolioAllocation,
} from "@/types/database";
import { AgendaQuorumBar } from "./AgendaQuorumBar";
import { DualTimers } from "./DualTimers";
import { LeaderboardSlideOver } from "./LeaderboardSlideOver";
import { SpeakersQueue } from "./SpeakersQueue";

export interface ChairCommittee {
  id: string;
  name: string;
  abbreviation: string | null;
  agenda: string | null;
  portfolios: PortfolioAllocation[];
}

interface Props {
  committee: ChairCommittee;
  initialSession: ChairingSession | null;
  userId: string;
}

export function ChairConsole({ committee, initialSession, userId }: Props) {
  const supabase = useMemo(() => createClient(), []);
  const [session, setSession] = useState<ChairingSession | null>(initialSession);
  const [portfolios, setPortfolios] = useState<PortfolioAllocation[]>(committee.portfolios);
  const [mode, setMode] = useState<"gsl" | "moderated_caucus">("gsl");
  const [yieldKind, setYieldKind] = useState<YieldKind>("none");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [logCount, setLogCount] = useState(0);

  const speaker = useCountdown(session?.speaking_time_seconds ?? 90, playChime);
  const caucus = useCountdown(600, playChime);

  const queue = useMemo(() => session?.speakers_list ?? [], [session?.speakers_list]);

  const patchSession = useCallback(
    async (patch: Partial<ChairingSession>): Promise<boolean> => {
      if (!session) return false;
      const prev = session;
      setSession({ ...prev, ...patch });
      setError(null);
      const { error: err } = await supabase.from("chairing_sessions").update(patch).eq("id", prev.id);
      if (err) {
        setSession(prev);
        setError(
          err.code === "23505" ? "That session number is already used in this committee." : err.message,
        );
        return false;
      }
      return true;
    },
    [session, supabase],
  );

  const startSession = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const { data: last } = await supabase
        .from("chairing_sessions")
        .select("session_number")
        .eq("committee_id", committee.id)
        .order("session_number", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (session && session.status !== "closed") {
        const { error: closeErr } = await supabase
          .from("chairing_sessions")
          .update({ status: "closed", ended_at: new Date().toISOString() })
          .eq("id", session.id);
        if (closeErr) {
          setError(closeErr.message);
          return;
        }
      }

      const { data, error: err } = await supabase
        .from("chairing_sessions")
        .insert({
          committee_id: committee.id,
          session_number: (last?.session_number ?? 0) + 1,
          title: committee.agenda?.trim() || "Agenda to be set",
          status: "in_progress",
          started_at: new Date().toISOString(),
          speaking_time_seconds: session?.speaking_time_seconds ?? 90,
          chair_user_id: userId,
        })
        .select("*")
        .single();
      if (err || !data) {
        setError(err?.message ?? "Could not open a session.");
        return;
      }
      setSession(data as ChairingSession);
      speaker.reset((data as ChairingSession).speaking_time_seconds);
      setYieldKind("none");
    } finally {
      setBusy(false);
    }
  }, [supabase, committee, session, userId, speaker]);

  const writeRoll = useCallback(
    async (next: PortfolioAllocation[]) => {
      const prev = portfolios;
      setPortfolios(next);
      setError(null);
      const { error: err } = await supabase
        .from("committee_portfolios")
        .update({ portfolios: next })
        .eq("id", committee.id);
      if (err) {
        setPortfolios(prev);
        setError(err.message);
      }
    },
    [portfolios, supabase, committee.id],
  );

  const setAttendance = useCallback(
    (name: string, status: AttendanceStatus | undefined) =>
      writeRoll(portfolios.map((p) => (p.name === name ? { ...p, attendance: status } : p))),
    [portfolios, writeRoll],
  );

  const bulkAttendance = useCallback(
    (status: AttendanceStatus | undefined) =>
      writeRoll(portfolios.map((p) => ({ ...p, attendance: status }))),
    [portfolios, writeRoll],
  );

  const nextSpeaker = useCallback(async () => {
    if (!session || queue.length === 0) return;
    setBusy(true);
    try {
      const current = queue[0];
      const { error: err } = await supabase.from("speech_logs").insert({
        session_id: session.id,
        speaker_name: current,
        portfolio: current,
        kind: mode,
        duration_seconds: speaker.elapsedSeconds,
        notes: encodeYield(yieldKind) || null,
      });
      if (err) {
        setError(`Could not log the speech: ${err.message}`);
        return;
      }
      setLogCount((n) => n + 1);
      speaker.reset();
      setYieldKind("none");
      await patchSession({ speakers_list: queue.slice(1) });
    } finally {
      setBusy(false);
    }
  }, [session, queue, supabase, mode, speaker, yieldKind, patchSession]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="space-y-6">
        {error && (
          <p role="alert" className="surface-card border-l-4 p-4 text-sm text-ink">
            {error}
          </p>
        )}

        <AgendaQuorumBar
          session={session}
          portfolios={portfolios}
          onStartSession={startSession}
          onPatchSession={(p) => void patchSession(p)}
          onAttendance={(n, s) => void setAttendance(n, s)}
          onBulkAttendance={(s) => void bulkAttendance(s)}
        />

        <DualTimers
          speaker={speaker}
          caucus={caucus}
          speakingSeconds={session?.speaking_time_seconds ?? 90}
          currentSpeaker={queue[0] ?? null}
          busy={busy}
          onSpeakingSecondsChange={(n) => {
            speaker.reset(n);
            void patchSession({ speaking_time_seconds: n });
          }}
          onNextSpeaker={() => void nextSpeaker()}
        />

        <SpeakersQueue
          queue={queue}
          portfolios={portfolios}
          mode={mode}
          yieldKind={yieldKind}
          disabled={!session}
          onModeChange={setMode}
          onYieldChange={setYieldKind}
          onQueueChange={(q) => void patchSession({ speakers_list: q })}
          onOpenLeaderboard={() => setLeaderboardOpen(true)}
        />

        <LeaderboardSlideOver
          open={leaderboardOpen}
          onClose={() => setLeaderboardOpen(false)}
          committeeId={committee.id}
          committeeName={committee.name}
          refreshKey={logCount}
        />
      </div>
    </MotionConfig>
  );
}
