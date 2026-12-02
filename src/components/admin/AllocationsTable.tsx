"use client";

import { useState, useTransition } from "react";
import { confirmAllotment, deleteApplication, setApplicationStatus } from "@/app/actions/allotments";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { EditorialButton } from "@/components/motion/EditorialMotion";
import { portfolioKey } from "@/lib/allotments";
import type { ApplicationStatus, FormAnswer } from "@/types/database";

export interface AdminCommittee {
  id: string;
  name: string;
  /** Portfolio names still open. */
  open: string[];
}

export interface DelegateRowData {
  id: string;
  full_name: string;
  email: string;
  school: string | null;
  grade: string | null;
  status: ApplicationStatus;
  experience: string | null;
  committee_id: string | null;
  committee_preferences: string[];
  portfolio_preferences: string[];
  allocated_portfolio: string | null;
  answers: FormAnswer[];
  created_at: string;
}

export interface EbRowData {
  id: string;
  full_name: string;
  email: string;
  grade: string | null;
  position: string;
  committee_preference: string | null;
  experience: string | null;
  motivation: string | null;
  answers: FormAnswer[];
  status: ApplicationStatus;
  created_at: string;
}

function Answers({ answers }: { answers: FormAnswer[] }) {
  if (!answers?.length) return null;
  return (
    <dl className="mt-2 space-y-1">
      {answers.map((a, i) => (
        <div key={i}>
          <dt className="font-medium text-ink/80">{a.label}</dt>
          <dd className="whitespace-pre-wrap">{a.value}</dd>
        </div>
      ))}
    </dl>
  );
}

const TRIAGE: ApplicationStatus[] = ["pending", "shortlisted", "accepted", "waitlisted", "rejected"];
const selectClass =
  "w-full border border-hairline bg-canvas px-2 py-2 text-sm text-ink outline-none focus:border-primary disabled:opacity-50";

function StatusBadge({ status }: { status: ApplicationStatus }) {
  return (
    <span className="meta-mono inline-block border border-hairline px-2 py-1 text-ink/70">
      {status}
    </span>
  );
}

function StatusSelect({
  kind,
  id,
  status,
  eventSlug,
  onError,
}: {
  kind: "delegate" | "eb";
  id: string;
  status: ApplicationStatus;
  eventSlug: string;
  onError: (m: string) => void;
}) {
  const [pending, start] = useTransition();
  return (
    <select
      aria-label="Application status"
      className={selectClass}
      value={status}
      disabled={pending}
      onChange={(e) =>
        start(async () => {
          const res = await setApplicationStatus({
            kind,
            id,
            status: e.target.value as ApplicationStatus,
            eventSlug,
          });
          if (!res.ok) onError(res.error ?? "Could not update status.");
        })
      }
    >
      {TRIAGE.map((s) => (
        <option key={s}>{s}</option>
      ))}
    </select>
  );
}

function DeleteApplication({
  kind,
  id,
  name,
  eventSlug,
  allotted,
  onError,
}: {
  kind: "delegate" | "eb";
  id: string;
  name: string;
  eventSlug: string;
  allotted?: boolean;
  onError: (m: string) => void;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        const extra = allotted ? " Their allotted portfolio will be released." : "";
        if (!window.confirm(`Delete the application from ${name}? This cannot be undone.${extra}`)) return;
        start(async () => {
          const res = await deleteApplication({ kind, id, eventSlug });
          if (!res.ok) return onError(res.error ?? "Could not delete.");
          router.refresh();
        });
      }}
      className="mt-3 inline-flex items-center gap-1.5 border border-hairline px-2.5 py-1.5 text-xs font-semibold text-danger transition-colors hover:border-danger disabled:opacity-40"
    >
      <Trash2 size={12} aria-hidden="true" />
      Delete
    </button>
  );
}

function DelegateRow({
  app,
  committees,
  eventSlug,
}: {
  app: DelegateRowData;
  committees: AdminCommittee[];
  eventSlug: string;
}) {
  const byId = new Map(committees.map((c) => [c.id, c]));
  const initialCommittee =
    app.committee_id && byId.has(app.committee_id) ? app.committee_id : (committees[0]?.id ?? "");
  const [committeeId, setCommitteeId] = useState(initialCommittee);
  const [portfolio, setPortfolio] = useState("");
  const [pending, start] = useTransition();
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  const open = byId.get(committeeId)?.open ?? [];
  const allotted = app.status === "allotted";
  const prefNames = app.committee_preferences
    .map((id, i) => `${i + 1}. ${byId.get(id)?.name ?? "Unknown"}`)
    .join("  ");

  function confirm() {
    setNote(null);
    start(async () => {
      const res = await confirmAllotment({
        applicationId: app.id,
        portfolioId: portfolioKey(committeeId, portfolio),
        eventSlug,
      });
      setNote(res.ok ? { ok: true, text: res.message } : { ok: false, text: res.error });
      if (res.ok) setPortfolio("");
    });
  }

  return (
    <tr className="border-t-hairline align-top">
      <td className="p-4">
        <p className="font-medium">{app.full_name}</p>
        <p className="text-xs text-ink/60">{app.email}</p>
        <p className="text-xs text-ink/60">
          {[app.school, app.grade && `Grade ${app.grade}`].filter(Boolean).join(" · ")}
        </p>
        <details className="mt-2 text-xs text-ink/70">
          <summary className="cursor-pointer text-primary">Experience</summary>
          <p className="mt-1 whitespace-pre-wrap">{app.experience ?? "None provided."}</p>
          <Answers answers={app.answers} />
        </details>
      </td>
      <td className="p-4 text-xs text-ink/70">
        <p>{prefNames || "None"}</p>
        {app.portfolio_preferences.length > 0 && (
          <ul className="mt-2 space-y-1">
            {app.portfolio_preferences.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        )}
      </td>
      <td className="w-40 p-4">
        {allotted ? (
          <StatusBadge status="allotted" />
        ) : (
          <StatusSelect
            kind="delegate"
            id={app.id}
            status={app.status}
            eventSlug={eventSlug}
            onError={(t) => setNote({ ok: false, text: t })}
          />
        )}
        <DeleteApplication
          kind="delegate"
          id={app.id}
          name={app.full_name}
          eventSlug={eventSlug}
          allotted={allotted}
          onError={(t) => setNote({ ok: false, text: t })}
        />
      </td>
      <td className="w-80 p-4">
        {allotted ? (
          <p className="text-sm">
            <span className="font-medium">{app.allocated_portfolio}</span>
            <span className="block text-xs text-ink/60">{byId.get(app.committee_id ?? "")?.name}</span>
          </p>
        ) : app.status === "rejected" ? (
          <p className="text-xs text-ink/60">Rejected applications cannot be allotted.</p>
        ) : (
          <div className="space-y-2">
            <select
              aria-label="Committee"
              className={selectClass}
              value={committeeId}
              onChange={(e) => {
                setCommitteeId(e.target.value);
                setPortfolio("");
              }}
            >
              {committees.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.open.length} open)
                </option>
              ))}
            </select>
            <select
              aria-label="Available portfolio"
              className={selectClass}
              value={portfolio}
              disabled={open.length === 0}
              onChange={(e) => setPortfolio(e.target.value)}
            >
              <option value="">{open.length === 0 ? "No open portfolios" : "Select portfolio"}</option>
              {open.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
            <EditorialButton
              type="button"
              disabled={pending || !portfolio}
              onClick={confirm}
              className="w-full border border-primary bg-primary px-4 py-2 text-sm font-semibold text-on-primary transition-opacity duration-200 hover:opacity-90 disabled:opacity-50"
            >
              {pending ? "Confirming..." : "Confirm Allotment"}
            </EditorialButton>
          </div>
        )}
        <p
          aria-live="polite"
          className={`mt-2 text-xs ${note?.ok ? "text-ink/70" : "text-danger"}`}
        >
          {note?.text}
        </p>
      </td>
    </tr>
  );
}

export function DelegateTable({
  apps,
  committees,
  eventSlug,
}: {
  apps: DelegateRowData[];
  committees: AdminCommittee[];
  eventSlug: string;
}) {
  return (
    <div className="surface-card overflow-x-auto">
      <table className="w-full min-w-[56rem] text-left text-sm">
        <thead>
          <tr className="meta-mono text-ink/60">
            <th className="p-4 font-normal">Applicant</th>
            <th className="p-4 font-normal">Preferences</th>
            <th className="p-4 font-normal">Status</th>
            <th className="p-4 font-normal">Allotment</th>
          </tr>
        </thead>
        <tbody>
          {apps.map((a) => (
            <DelegateRow key={a.id} app={a} committees={committees} eventSlug={eventSlug} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function EbRow({ app, eventSlug }: { app: EbRowData; eventSlug: string }) {
  const [err, setErr] = useState("");
  return (
    <tr className="border-t-hairline align-top">
      <td className="p-4">
        <p className="font-medium">{app.full_name}</p>
        <p className="text-xs text-ink/60">{app.email}</p>
        {app.grade && <p className="text-xs text-ink/60">Grade {app.grade}</p>}
      </td>
      <td className="p-4 text-xs text-ink/70">
        <p className="meta-mono text-ink/80">{app.position.replace("_", " ")}</p>
        <p className="mt-1">{app.committee_preference ?? "No committee preference"}</p>
      </td>
      <td className="max-w-md p-4 text-xs text-ink/70">
        <details>
          <summary className="cursor-pointer text-primary">Experience and motivation</summary>
          <p className="mt-1 whitespace-pre-wrap">{app.experience}</p>
          <p className="mt-2 whitespace-pre-wrap">{app.motivation}</p>
          <Answers answers={app.answers} />
        </details>
      </td>
      <td className="w-44 p-4">
        <StatusSelect
          kind="eb"
          id={app.id}
          status={app.status}
          eventSlug={eventSlug}
          onError={setErr}
        />
        <DeleteApplication kind="eb" id={app.id} name={app.full_name} eventSlug={eventSlug} onError={setErr} />
        <p aria-live="polite" className="mt-2 text-xs text-danger">
          {err}
        </p>
      </td>
    </tr>
  );
}

export function EbTable({ apps, eventSlug }: { apps: EbRowData[]; eventSlug: string }) {
  return (
    <div className="surface-card overflow-x-auto">
      <table className="w-full min-w-[48rem] text-left text-sm">
        <thead>
          <tr className="meta-mono text-ink/60">
            <th className="p-4 font-normal">Applicant</th>
            <th className="p-4 font-normal">Position</th>
            <th className="p-4 font-normal">Statement</th>
            <th className="p-4 font-normal">Status</th>
          </tr>
        </thead>
        <tbody>
          {apps.map((a) => (
            <EbRow key={a.id} app={a} eventSlug={eventSlug} />
          ))}
        </tbody>
      </table>
    </div>
  );
}
