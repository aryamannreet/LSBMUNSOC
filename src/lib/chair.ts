import type { AttendanceStatus, PortfolioAllocation } from "@/types/database";

export type YieldKind = "none" | "chair" | "delegate" | "questions" | "comments";

export const YIELD_LABEL: Record<YieldKind, string> = {
  none: "No yield",
  chair: "Chair",
  delegate: "Delegate",
  questions: "Questions",
  comments: "Comments",
};

export const YIELD_KINDS = Object.keys(YIELD_LABEL) as YieldKind[];

/** Encoded into `speech_logs.notes` so no schema change is needed. */
export function encodeYield(kind: YieldKind, to?: string): string {
  return kind === "none" ? "" : `yield=${kind}${to ? `;to=${to}` : ""}`;
}

export function decodeYield(notes: string | null): YieldKind {
  const m = /(?:^|;)yield=(\w+)/.exec(notes ?? "");
  const v = m?.[1] as YieldKind | undefined;
  return v && v in YIELD_LABEL ? v : "none";
}

export function simpleMajority(n: number): number {
  return n <= 0 ? 0 : Math.floor(n / 2) + 1;
}

export function twoThirdsMajority(n: number): number {
  return n <= 0 ? 0 : Math.ceil((2 * n) / 3);
}

export interface RollSummary {
  total: number;
  present: number;
  presentVoting: number;
  absent: number;
  uncalled: number;
  /** Delegations in the room (Present + Present & Voting). */
  inRoom: number;
  quorum: number;
  hasQuorum: boolean;
}

export function summarizeRoll(portfolios: PortfolioAllocation[]): RollSummary {
  const count = (s: AttendanceStatus) => portfolios.filter((p) => p.attendance === s).length;
  const present = count("present");
  const presentVoting = count("present_voting");
  const absent = count("absent");
  const total = portfolios.length;
  const inRoom = present + presentVoting;
  const quorum = simpleMajority(total);
  return {
    total,
    present,
    presentVoting,
    absent,
    uncalled: total - inRoom - absent,
    inRoom,
    quorum,
    hasQuorum: total > 0 && inRoom >= quorum,
  };
}

export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.ceil(totalSeconds));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, "0")}`;
}

/** Quote a CSV cell and neutralize spreadsheet formula injection. */
export function csvCell(value: string | number): string {
  let s = String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

export function toCsv(rows: (string | number)[][]): string {
  return rows.map((r) => r.map(csvCell).join(",")).join("\r\n");
}

export function downloadCsv(filename: string, rows: (string | number)[][]) {
  const blob = new Blob([toCsv(rows)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
