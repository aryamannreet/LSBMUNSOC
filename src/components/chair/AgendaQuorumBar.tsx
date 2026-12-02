"use client";

import { useState } from "react";
import {
  simpleMajority,
  summarizeRoll,
  twoThirdsMajority,
} from "@/lib/chair";
import type {
  AttendanceStatus,
  ChairingSession,
  ChairingSessionStatus,
  PortfolioAllocation,
} from "@/types/database";
import { Btn, inputClass } from "./ui";

const ATTENDANCE: { value: AttendanceStatus; label: string }[] = [
  { value: "present", label: "Present" },
  { value: "present_voting", label: "Present & Voting" },
  { value: "absent", label: "Absent" },
];

const STATUS_LABEL: Record<ChairingSessionStatus, string> = {
  scheduled: "Scheduled",
  in_progress: "In progress",
  suspended: "Suspended",
  closed: "Closed",
};

interface Props {
  session: ChairingSession | null;
  portfolios: PortfolioAllocation[];
  onStartSession: () => void;
  onPatchSession: (patch: Partial<ChairingSession>) => void;
  onAttendance: (name: string, status: AttendanceStatus | undefined) => void;
  onBulkAttendance: (status: AttendanceStatus | undefined) => void;
}

function Stat({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className="border-hairline bg-card px-4 py-3">
      <p className="meta-mono text-ink/60">{label}</p>
      <p className="mt-1 font-mono text-2xl tabular-nums text-primary">{value}</p>
      {hint && <p className="meta-mono mt-1 text-ink/50">{hint}</p>}
    </div>
  );
}

function SessionFields({
  session,
  onStartSession,
  onPatchSession,
}: {
  session: ChairingSession;
  onStartSession: () => void;
  onPatchSession: (patch: Partial<ChairingSession>) => void;
}) {
  // Drafts reset by remounting (key) whenever the persisted row changes.
  const [title, setTitle] = useState(session.title);
  const [motion, setMotion] = useState(session.current_motion ?? "");
  const [number, setNumber] = useState(String(session.session_number));

  return (
    <div className="grid gap-4 md:grid-cols-[6rem_1fr_1fr_auto]">
          <div>
            <label className="meta-mono text-ink/60" htmlFor="session-number">
              Session
            </label>
            <input
              id="session-number"
              type="number"
              min={1}
              inputMode="numeric"
              className={`${inputClass} mt-1 font-mono tabular-nums`}
              value={number}
              onChange={(e) => setNumber(e.target.value)}
              onBlur={() => {
                const n = Number.parseInt(number, 10);
                if (Number.isInteger(n) && n > 0 && n !== session.session_number) {
                  onPatchSession({ session_number: n });
                } else {
                  setNumber(String(session.session_number));
                }
              }}
            />
          </div>
          <div>
            <label className="meta-mono text-ink/60" htmlFor="active-agenda">
              Active agenda
            </label>
            <input
              id="active-agenda"
              className={`${inputClass} mt-1`}
              value={title}
              maxLength={200}
              onChange={(e) => setTitle(e.target.value)}
              onBlur={() => {
                const t = title.trim();
                if (t && t !== session.title) onPatchSession({ title: t });
                else setTitle(session.title);
              }}
            />
          </div>
          <div>
            <label className="meta-mono text-ink/60" htmlFor="current-motion">
              Motion on the floor
            </label>
            <input
              id="current-motion"
              className={`${inputClass} mt-1`}
              value={motion}
              maxLength={300}
              placeholder="e.g. Moderated caucus, 10 min, 60 s"
              onChange={(e) => setMotion(e.target.value)}
              onBlur={() => {
                const m = motion.trim();
                if (m !== (session.current_motion ?? "")) onPatchSession({ current_motion: m || null });
              }}
            />
          </div>
          <div className="flex items-end">
            <Btn onClick={onStartSession}>New session</Btn>
          </div>
        </div>
  );
}

export function AgendaQuorumBar({
  session,
  portfolios,
  onStartSession,
  onPatchSession,
  onAttendance,
  onBulkAttendance,
}: Props) {
  const roll = summarizeRoll(portfolios);

  return (
    <section aria-labelledby="agenda-heading" className="surface-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="agenda-heading" className="font-serif text-2xl font-normal text-primary">
          Agenda &amp; Quorum
        </h2>
        {session && (
          <div className="flex items-center gap-2">
            <label className="meta-mono text-ink/60" htmlFor="session-status">
              Status
            </label>
            <select
              id="session-status"
              className={`${inputClass} w-auto`}
              value={session.status}
              onChange={(e) => {
                const status = e.target.value as ChairingSessionStatus;
                onPatchSession({
                  status,
                  ...(status === "closed" ? { ended_at: new Date().toISOString() } : {}),
                  ...(status === "in_progress" && !session.started_at
                    ? { started_at: new Date().toISOString() }
                    : {}),
                });
              }}
            >
              {Object.entries(STATUS_LABEL).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
      <div className="accent-rule my-4 w-12" />

      {!session ? (
        <div className="flex flex-wrap items-center gap-4">
          <p className="text-sm text-ink/70">No session is open for this committee yet.</p>
          <Btn variant="primary" onClick={onStartSession}>
            Open session
          </Btn>
        </div>
      ) : (
        <SessionFields
          key={`${session.id}|${session.title}|${session.current_motion}|${session.session_number}`}
          session={session}
          onStartSession={onStartSession}
          onPatchSession={onPatchSession}
        />
      )}

      {/* Quorum */}
      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-5" role="group" aria-label="Quorum summary">
        <Stat label="Delegations" value={roll.total} />
        <Stat label="Present" value={roll.present} />
        <Stat label="Present & voting" value={roll.presentVoting} />
        <Stat label="Absent" value={roll.absent} hint={roll.uncalled ? `${roll.uncalled} not called` : undefined} />
        <Stat
          label="Quorum"
          value={`${roll.inRoom}/${roll.quorum}`}
          hint={roll.total === 0 ? "No portfolios" : roll.hasQuorum ? "Quorum met" : "Quorum not met"}
        />
      </div>

      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-96 border-hairline text-left text-sm">
          <caption className="sr-only">Majorities required</caption>
          <thead>
            <tr className="meta-mono border-b-hairline text-ink/60">
              <th scope="col" className="px-3 py-2 font-normal">Vote basis</th>
              <th scope="col" className="px-3 py-2 font-normal">N</th>
              <th scope="col" className="px-3 py-2 font-normal">Simple majority</th>
              <th scope="col" className="px-3 py-2 font-normal">Two-thirds</th>
            </tr>
          </thead>
          <tbody className="font-mono tabular-nums">
            {[
              { label: "Procedural (all in room)", n: roll.inRoom },
              { label: "Substantive (present & voting)", n: roll.presentVoting },
            ].map((r) => (
              <tr key={r.label} className="border-b-hairline last:border-b-0">
                <th scope="row" className="px-3 py-2 font-sans font-medium">{r.label}</th>
                <td className="px-3 py-2">{r.n}</td>
                <td className="px-3 py-2 text-primary">{simpleMajority(r.n)}</td>
                <td className="px-3 py-2 text-primary">{twoThirdsMajority(r.n)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Roll call */}
      <div className="mt-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-serif text-lg font-normal text-primary">Roll call</h3>
          {portfolios.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <Btn onClick={() => onBulkAttendance("present_voting")}>All present &amp; voting</Btn>
              <Btn variant="ghost" onClick={() => onBulkAttendance(undefined)}>
                Clear
              </Btn>
            </div>
          )}
        </div>
        {portfolios.length === 0 ? (
          <p className="surface-card mt-3 p-5 text-sm text-ink/70">
            This committee has no portfolios yet. Add them in the allocations tools to take roll.
          </p>
        ) : (
          <ul className="mt-3 grid gap-2 md:grid-cols-2">
            {portfolios.map((p) => (
              <li
                key={p.name}
                className="flex flex-wrap items-center justify-between gap-2 border-hairline bg-card px-3 py-2"
              >
                <span className="text-sm font-medium">{p.name}</span>
                <div role="group" aria-label={`Attendance for ${p.name}`} className="flex">
                  {ATTENDANCE.map((a) => {
                    const on = p.attendance === a.value;
                    return (
                      <button
                        key={a.value}
                        type="button"
                        aria-pressed={on}
                        onClick={() => onAttendance(p.name, on ? undefined : a.value)}
                        className={`meta-mono -ml-px border px-2 py-2 first:ml-0 ${
                          on
                            ? "border-primary bg-primary text-on-primary"
                            : "border-hairline bg-card text-ink/70 hover:border-primary"
                        }`}
                      >
                        {a.label}
                      </button>
                    );
                  })}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
