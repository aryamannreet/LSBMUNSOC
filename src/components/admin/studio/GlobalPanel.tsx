"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Save, Trash2 } from "lucide-react";
import {
  deleteResource,
  deleteSecretariat,
  saveResource,
  saveSecretariat,
  saveSetting,
} from "@/app/actions/studio";
import type { StudioData } from "@/lib/studio";
import type { Resource, ResourceCategory, Secretariat, SocietySetting } from "@/types/database";
import { MediaField } from "./MediaField";
import { Btn, Field, inputCls } from "./ui";

export type GlobalSection = "settings" | "secretariat" | "resources";

const CATEGORIES: { value: ResourceCategory; label: string }[] = [
  { value: "background_guide", label: "Background guide" },
  { value: "rules_of_procedure", label: "Rules of procedure" },
  { value: "handbook", label: "Handbook" },
  { value: "form", label: "Form" },
  { value: "moot_memorial_guide", label: "Moot memorial guide" },
  { value: "position_paper", label: "Position paper" },
  { value: "other", label: "Other" },
];

interface Props {
  section: GlobalSection;
  data: StudioData;
  onStatus: (message: string) => void;
  onSaved: () => void;
}

/** Inspector for society-wide content. Each section is a list plus one edit form. */
export function GlobalPanel({ section, data, onStatus, onSaved }: Props) {
  if (section === "settings") return <Settings rows={data.settings} onStatus={onStatus} onSaved={onSaved} />;
  if (section === "secretariat")
    return <SecretariatEditor rows={data.secretariat} onStatus={onStatus} onSaved={onSaved} />;
  return <ResourcesEditor rows={data.resources} onStatus={onStatus} onSaved={onSaved} />;
}

interface SectionProps<T> {
  rows: T[];
  onStatus: (message: string) => void;
  onSaved: () => void;
}

function useRun(onStatus: (m: string) => void, onSaved: () => void) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const run = (job: () => Promise<{ ok: boolean; error?: string }>, success: string, after?: () => void) =>
    start(async () => {
      const res = await job();
      if (res.ok) {
        onStatus(success);
        after?.();
        onSaved();
        router.refresh();
      } else {
        onStatus(res.error ?? "Something went wrong.");
      }
    });
  return { pending, run };
}

function RowList<T extends { id: string }>({
  rows,
  selectedId,
  label,
  onSelect,
  onNew,
}: {
  rows: T[];
  selectedId: string | null;
  label: (row: T) => string;
  onSelect: (row: T) => void;
  onNew: () => void;
}) {
  return (
    <div className="mb-4">
      <ul className="max-h-48 overflow-y-auto border border-[#E2E8F0] bg-white">
        {rows.map((row) => (
          <li key={row.id}>
            <button
              type="button"
              onClick={() => onSelect(row)}
              aria-current={row.id === selectedId}
              className={`block w-full truncate border-b border-[#E2E8F0] px-3 py-2 text-left text-sm last:border-b-0 ${
                row.id === selectedId ? "bg-primary/5 font-semibold text-primary" : "text-ink hover:bg-[#F9F8F6]"
              }`}
            >
              {label(row)}
            </button>
          </li>
        ))}
        {rows.length === 0 && <li className="px-3 py-3 text-sm text-ink/60">Nothing here yet.</li>}
      </ul>
      <Btn className="mt-2" onClick={onNew}>
        <Plus size={13} aria-hidden="true" />
        New
      </Btn>
    </div>
  );
}

/* -------------------------------- settings -------------------------------- */

function Settings({ rows, onStatus, onSaved }: SectionProps<SocietySetting>) {
  const { pending, run } = useRun(onStatus, onSaved);
  const [row, setRow] = useState<SocietySetting | null>(null);
  const [key, setKey] = useState("");
  const [valueJson, setValueJson] = useState("{}");
  const [description, setDescription] = useState("");
  const [isPublic, setIsPublic] = useState(true);

  const load = (r: SocietySetting | null) => {
    setRow(r);
    setKey(r?.key ?? "");
    setValueJson(JSON.stringify(r?.value ?? {}, null, 2));
    setDescription(r?.description ?? "");
    setIsPublic(r?.is_public ?? true);
  };

  return (
    <div>
      <RowList rows={rows} selectedId={row?.id ?? null} label={(r) => r.key} onSelect={load} onNew={() => load(null)} />
      <div className="space-y-3">
        <Field label="Key">
          <input value={key} onChange={(e) => setKey(e.target.value)} className={inputCls} />
        </Field>
        <Field label="Value (JSON)">
          <textarea
            value={valueJson}
            onChange={(e) => setValueJson(e.target.value)}
            rows={8}
            spellCheck={false}
            className={`${inputCls} font-mono text-xs`}
          />
        </Field>
        <Field label="Description">
          <input value={description} onChange={(e) => setDescription(e.target.value)} className={inputCls} />
        </Field>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={isPublic}
            onChange={(e) => setIsPublic(e.target.checked)}
            className="accent-[#1565B4]"
          />
          Public (readable by visitors)
        </label>
        <Btn
          variant="primary"
          disabled={pending}
          onClick={() =>
            run(() => saveSetting({ id: row?.id, key, valueJson, description, is_public: isPublic }), "Setting saved.")
          }
        >
          <Save size={13} aria-hidden="true" />
          Save setting
        </Btn>
      </div>
    </div>
  );
}

/* ------------------------------- secretariat ------------------------------ */

interface SecForm {
  name: string;
  title: string;
  bio: string;
  grade: string;
  photo_url: string;
  tier: Secretariat["tier"];
  sort_order: number;
  is_published: boolean;
}

function SecretariatEditor({ rows, onStatus, onSaved }: SectionProps<Secretariat>) {
  const { pending, run } = useRun(onStatus, onSaved);
  const blank: SecForm = { name: "", title: "", bio: "", grade: "", photo_url: "", tier: "executive", sort_order: 0, is_published: true };
  const [row, setRow] = useState<Secretariat | null>(null);
  const [form, setForm] = useState<SecForm>(blank);

  const load = (r: Secretariat | null) => {
    setRow(r);
    setForm(
      r
        ? {
            name: r.name,
            title: r.title,
            bio: r.bio ?? "",
            grade: r.grade ?? "",
            photo_url: r.photo_url ?? "",
            tier: r.tier,
            sort_order: r.sort_order,
            is_published: r.is_published,
          }
        : blank,
    );
  };
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <div>
      <RowList rows={rows} selectedId={row?.id ?? null} label={(r) => `${r.name}, ${r.title}`} onSelect={load} onNew={() => load(null)} />
      <div className="space-y-3">
        <Field label="Name">
          <input value={form.name} onChange={(e) => set("name", e.target.value)} className={inputCls} />
        </Field>
        <Field label="Title">
          <input value={form.title} onChange={(e) => set("title", e.target.value)} className={inputCls} />
        </Field>
        <Field label="Bio">
          <textarea value={form.bio} onChange={(e) => set("bio", e.target.value)} rows={3} className={inputCls} />
        </Field>
        <div className="grid grid-cols-3 gap-2">
          <Field label="Grade">
            <input value={form.grade} onChange={(e) => set("grade", e.target.value)} className={inputCls} />
          </Field>
          <Field label="Tier">
            <select
              value={form.tier}
              onChange={(e) => set("tier", e.target.value as Secretariat["tier"])}
              className={inputCls}
            >
              <option value="executive">Executive</option>
              <option value="head">Head</option>
            </select>
          </Field>
          <Field label="Order">
            <input
              type="number"
              value={form.sort_order}
              onChange={(e) => set("sort_order", Number(e.target.value))}
              className={inputCls}
            />
          </Field>
        </div>
        <Field label="Photo">
          <MediaField value={form.photo_url} onChange={(v) => set("photo_url", v)} accept="image" folder="society/secretariat" />
        </Field>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.is_published}
            onChange={(e) => set("is_published", e.target.checked)}
            className="accent-[#1565B4]"
          />
          Published
        </label>
        <div className="flex gap-2">
          <Btn
            variant="primary"
            disabled={pending}
            onClick={() => run(() => saveSecretariat({ id: row?.id, ...form }), "Secretariat member saved.", () => !row && load(null))}
          >
            <Save size={13} aria-hidden="true" />
            Save member
          </Btn>
          {row && (
            <Btn
              variant="danger"
              disabled={pending}
              onClick={() => {
                if (window.confirm(`Delete ${row.name}? This cannot be undone.`)) {
                  run(() => deleteSecretariat(row.id), "Member deleted.", () => load(null));
                }
              }}
            >
              <Trash2 size={13} aria-hidden="true" />
              Delete
            </Btn>
          )}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------- resources ------------------------------- */

function ResourcesEditor({ rows, onStatus, onSaved }: SectionProps<Resource>) {
  const { pending, run } = useRun(onStatus, onSaved);
  const blank = {
    title: "",
    description: "",
    category: "other" as ResourceCategory,
    doc_code: "",
    file_url: "",
    sort_order: 0,
    is_public: true,
  };
  const [row, setRow] = useState<Resource | null>(null);
  const [form, setForm] = useState(blank);

  const load = (r: Resource | null) => {
    setRow(r);
    setForm(
      r
        ? {
            title: r.title,
            description: r.description ?? "",
            category: r.category,
            doc_code: r.doc_code ?? "",
            file_url: r.file_url,
            sort_order: r.sort_order,
            is_public: r.is_public,
          }
        : blank,
    );
  };
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <div>
      <RowList rows={rows} selectedId={row?.id ?? null} label={(r) => r.title} onSelect={load} onNew={() => load(null)} />
      <div className="space-y-3">
        <Field label="Title">
          <input value={form.title} onChange={(e) => set("title", e.target.value)} className={inputCls} />
        </Field>
        <Field label="Description">
          <textarea value={form.description} onChange={(e) => set("description", e.target.value)} rows={3} className={inputCls} />
        </Field>
        <div className="grid grid-cols-3 gap-2">
          <Field label="Category">
            <select
              value={form.category}
              onChange={(e) => set("category", e.target.value as ResourceCategory)}
              className={inputCls}
            >
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Doc code">
            <input value={form.doc_code} onChange={(e) => set("doc_code", e.target.value)} className={inputCls} />
          </Field>
          <Field label="Order">
            <input
              type="number"
              value={form.sort_order}
              onChange={(e) => set("sort_order", Number(e.target.value))}
              className={inputCls}
            />
          </Field>
        </div>
        <Field label="File (PDF or image)">
          <MediaField value={form.file_url} onChange={(v) => set("file_url", v)} accept="any" folder="society/resources" />
        </Field>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.is_public}
            onChange={(e) => set("is_public", e.target.checked)}
            className="accent-[#1565B4]"
          />
          Public
        </label>
        <div className="flex gap-2">
          <Btn
            variant="primary"
            disabled={pending}
            onClick={() => run(() => saveResource({ id: row?.id, ...form }), "Resource saved.", () => !row && load(null))}
          >
            <Save size={13} aria-hidden="true" />
            Save resource
          </Btn>
          {row && (
            <Btn
              variant="danger"
              disabled={pending}
              onClick={() => {
                if (window.confirm(`Delete "${row.title}"? This cannot be undone.`)) {
                  run(() => deleteResource(row.id), "Resource deleted.", () => load(null));
                }
              }}
            >
              <Trash2 size={13} aria-hidden="true" />
              Delete
            </Btn>
          )}
        </div>
      </div>
    </div>
  );
}
