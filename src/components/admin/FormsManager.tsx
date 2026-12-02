"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ExternalLink, Plus, Trash2, X } from "lucide-react";
import {
  createApplicationForm,
  deleteApplicationForm,
  setApplicationFormOpen,
} from "@/app/actions/forms";
import type { ApplicationFormKind, FormFieldType } from "@/types/database";

export interface FormSummary {
  id: string;
  kind: ApplicationFormKind;
  title: string;
  path: string;
  isOpen: boolean;
  questionCount: number;
  submissions: number;
}

interface DraftField {
  key: number;
  label: string;
  type: FormFieldType;
  required: boolean;
  /** One choice per line (select fields). */
  options: string;
}

const KIND_LABEL: Record<ApplicationFormKind, string> = {
  delegate: "Delegate registration & allotment",
  eb: "Executive Board application",
};

const input =
  "w-full border border-hairline bg-canvas px-2.5 py-2 text-sm text-ink outline-none focus:border-primary";

function FormRow({ form, eventSlug }: { form: FormSummary; eventSlug: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");

  function toggle() {
    setError("");
    start(async () => {
      const res = await setApplicationFormOpen({ eventSlug, formId: form.id, open: !form.isOpen });
      if (!res.ok) return setError(res.error);
      router.refresh();
    });
  }

  function remove() {
    const kept =
      form.submissions > 0
        ? ` Its ${form.submissions} submitted application${form.submissions === 1 ? "" : "s"} will be kept in Allocations.`
        : "";
    if (!window.confirm(`Delete the form "${form.title}"? The public page will stop working. This cannot be undone.${kept}`)) {
      return;
    }
    setError("");
    start(async () => {
      const res = await deleteApplicationForm({ eventSlug, formId: form.id });
      if (!res.ok) return setError(res.error);
      router.refresh();
    });
  }

  return (
    <li className="surface-card flex flex-wrap items-center justify-between gap-4 p-4">
      <div className="min-w-0">
        <p className="meta-mono text-ink/55">{KIND_LABEL[form.kind]}</p>
        <p className="mt-1 font-serif text-lg font-normal text-primary">{form.title}</p>
        <p className="mt-1 text-xs text-ink/60">
          {form.questionCount} extra question{form.questionCount === 1 ? "" : "s"} · {form.submissions} submission
          {form.submissions === 1 ? "" : "s"} ·{" "}
          <Link href={form.path} target="_blank" className="inline-flex items-center gap-1 text-primary hover:underline">
            {form.path}
            <ExternalLink size={11} aria-hidden="true" />
          </Link>
        </p>
        {error && (
          <p role="alert" className="mt-2 text-xs text-danger">
            {error}
          </p>
        )}
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={toggle}
          disabled={pending}
          aria-pressed={form.isOpen}
          className={`meta-mono border px-3 py-1.5 transition-colors disabled:opacity-50 ${
            form.isOpen ? "border-primary bg-primary text-on-primary" : "border-hairline bg-card text-ink/70"
          }`}
        >
          {form.isOpen ? "Open" : "Closed"}
        </button>
        <button
          type="button"
          onClick={remove}
          disabled={pending}
          className="inline-flex items-center gap-1.5 border border-hairline px-2.5 py-1.5 text-xs font-semibold text-danger transition-colors hover:border-danger disabled:opacity-40"
        >
          <Trash2 size={12} aria-hidden="true" />
          Delete
        </button>
      </div>
    </li>
  );
}

function CreateForm({ eventSlug, onDone }: { eventSlug: string; onDone: () => void }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const [kind, setKind] = useState<ApplicationFormKind>("delegate");
  const [title, setTitle] = useState("");
  const [intro, setIntro] = useState("");
  const [fields, setFields] = useState<DraftField[]>([]);
  const [nextKey, setNextKey] = useState(1);

  function update(key: number, patch: Partial<DraftField>) {
    setFields((fs) => fs.map((f) => (f.key === key ? { ...f, ...patch } : f)));
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    start(async () => {
      const res = await createApplicationForm({
        eventSlug,
        kind,
        title,
        intro,
        fields: fields.map((f) => ({
          label: f.label,
          type: f.type,
          required: f.required,
          options: f.type === "select" ? f.options.split("\n") : undefined,
        })),
      });
      if (!res.ok) return setError(res.error);
      onDone();
      router.refresh();
    });
  }

  return (
    <form onSubmit={submit} className="surface-card mt-3 space-y-4 p-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-xs font-medium text-ink/70">
          Form type
          <select value={kind} onChange={(e) => setKind(e.target.value as ApplicationFormKind)} className={`${input} mt-1`}>
            <option value="delegate">{KIND_LABEL.delegate}</option>
            <option value="eb">{KIND_LABEL.eb}</option>
          </select>
        </label>
        <label className="block text-xs font-medium text-ink/70">
          Title
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            minLength={3}
            maxLength={120}
            placeholder="e.g. Late delegate registration"
            className={`${input} mt-1`}
          />
        </label>
        <label className="block text-xs font-medium text-ink/70 sm:col-span-2">
          Intro (optional)
          <textarea
            value={intro}
            onChange={(e) => setIntro(e.target.value)}
            rows={2}
            maxLength={1000}
            className={`${input} mt-1`}
          />
        </label>
      </div>

      <p className="text-xs text-ink/60">
        {kind === "delegate"
          ? "Delegate forms always collect applicant details, experience and up to three committee preferences, which feed the allotment flow."
          : "EB forms always collect applicant details, experience, position and motivation."}{" "}
        Add any extra questions below.
      </p>

      <div className="space-y-3">
        {fields.map((f) => (
          <div key={f.key} className="grid gap-2 border border-hairline p-3 sm:grid-cols-[1fr_9rem_auto]">
            <input
              value={f.label}
              onChange={(e) => update(f.key, { label: e.target.value })}
              required
              maxLength={200}
              placeholder="Question"
              aria-label="Question"
              className={input}
            />
            <select
              value={f.type}
              onChange={(e) => update(f.key, { type: e.target.value as FormFieldType })}
              aria-label="Answer type"
              className={input}
            >
              <option value="text">Short answer</option>
              <option value="textarea">Long answer</option>
              <option value="select">Multiple choice</option>
            </select>
            <button
              type="button"
              aria-label="Remove question"
              onClick={() => setFields((fs) => fs.filter((x) => x.key !== f.key))}
              className="inline-flex h-9 w-9 items-center justify-center border border-hairline text-ink/60 hover:border-danger hover:text-danger"
            >
              <X size={14} aria-hidden="true" />
            </button>
            {f.type === "select" && (
              <textarea
                value={f.options}
                onChange={(e) => update(f.key, { options: e.target.value })}
                rows={3}
                placeholder="One choice per line"
                aria-label="Choices"
                className={`${input} sm:col-span-3`}
              />
            )}
            <label className="flex items-center gap-2 text-xs text-ink/70 sm:col-span-3">
              <input type="checkbox" checked={f.required} onChange={(e) => update(f.key, { required: e.target.checked })} />
              Required
            </label>
          </div>
        ))}
        <button
          type="button"
          disabled={fields.length >= 12}
          onClick={() => {
            setFields((fs) => [...fs, { key: nextKey, label: "", type: "text", required: false, options: "" }]);
            setNextKey((k) => k + 1);
          }}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline disabled:opacity-40"
        >
          <Plus size={12} aria-hidden="true" />
          Add extra question
        </button>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="border border-primary bg-primary px-4 py-2 text-sm font-semibold text-on-primary transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {pending ? "Creating..." : "Create form"}
        </button>
        <button type="button" onClick={onDone} className="text-sm text-ink/60 hover:text-ink">
          Cancel
        </button>
        {error && (
          <p role="alert" className="text-xs text-danger">
            {error}
          </p>
        )}
      </div>
    </form>
  );
}

/** Lists an event's application forms and lets staff create and remove them. */
export function FormsManager({ eventSlug, forms }: { eventSlug: string; forms: FormSummary[] }) {
  const [creating, setCreating] = useState(false);
  return (
    <div>
      <button
        type="button"
        onClick={() => setCreating((c) => !c)}
        aria-expanded={creating}
        className="mb-4 inline-flex items-center gap-1.5 border border-hairline bg-card px-3 py-2 text-sm font-semibold text-ink transition-colors hover:border-primary hover:text-primary"
      >
        <Plus size={14} aria-hidden="true" />
        New form
      </button>
      {creating && <CreateForm eventSlug={eventSlug} onDone={() => setCreating(false)} />}

      {forms.length === 0 ? (
        <div className="surface-card mt-4 p-8 text-sm text-ink/70">
          No forms yet. Create one to start accepting applications.
        </div>
      ) : (
        <ul className="mt-4 space-y-3">
          {forms.map((f) => (
            <FormRow key={f.id} form={f} eventSlug={eventSlug} />
          ))}
        </ul>
      )}
    </div>
  );
}
