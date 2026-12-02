const dateFmt = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const dayMonthFmt = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

/** YYYY-MM-DD or ISO timestamp -> "4 Dec 2026". */
export function formatDate(value: string | null | undefined): string {
  if (!value) return "Date to be announced";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "Date to be announced" : dateFmt.format(d);
}

/** "4-6 Dec 2026" style range; collapses to a single date when equal. */
export function formatDateRange(
  start: string | null | undefined,
  end: string | null | undefined,
): string {
  if (!start) return "Date to be announced";
  if (!end || end === start) return formatDate(start);
  const s = new Date(start);
  const e = new Date(end);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) return formatDate(start);
  const sameMonth =
    s.getUTCFullYear() === e.getUTCFullYear() && s.getUTCMonth() === e.getUTCMonth();
  return sameMonth
    ? `${s.getUTCDate()}–${dateFmt.format(e)}`
    : `${dayMonthFmt.format(s)} – ${dateFmt.format(e)}`;
}

export const EVENT_TYPE_LABEL = {
  mun: "Model UN",
  moot_court: "Moot Court",
  intra_mun: "Intra-MUN",
} as const;
