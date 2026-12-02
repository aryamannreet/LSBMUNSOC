"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Plus, Save, Trash2 } from "lucide-react";
import {
  deleteResource,
  deleteSecretariat,
  deleteSetting,
  saveResource,
  saveSecretariat,
  saveSetting,
} from "@/app/actions/studio";
import type { StudioData } from "@/lib/studio";
import type { Resource, ResourceCategory, Secretariat, SocietySetting } from "@/types/database";
import { HOME_SETTING_KEY, parseHomeContent, type HomeContent } from "@/lib/home-content";
import {
  DEFAULT_NAV,
  MAX_NAV_MODULES,
  MAX_NAV_SUBLINKS,
  isBuiltInNavId,
  NAV_SETTING_KEY,
  parseNavConfig,
  type NavConfig,
} from "@/lib/nav-config";
import { MediaField } from "./MediaField";
import { Btn, Field, inputCls } from "./ui";

export type GlobalSection = "home" | "menu" | "settings" | "secretariat" | "resources";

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
  if (section === "home") return <HomeEditor rows={data.settings} onStatus={onStatus} onSaved={onSaved} />;
  if (section === "menu") return <MenuEditor rows={data.settings} onStatus={onStatus} onSaved={onSaved} />;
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
      <ul className="max-h-48 overflow-y-auto border border-[color:var(--theme-border)] bg-card">
        {rows.map((row) => (
          <li key={row.id}>
            <button
              type="button"
              onClick={() => onSelect(row)}
              aria-current={row.id === selectedId}
              className={`block w-full truncate border-b border-[color:var(--theme-border)] px-3 py-2 text-left text-sm last:border-b-0 ${
                row.id === selectedId ? "bg-primary/5 font-semibold text-primary" : "text-ink hover:bg-primary/10"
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

/* ------------------------------- home page -------------------------------- */

function HomeEditor({ rows, onStatus, onSaved }: SectionProps<SocietySetting>) {
  const { pending, run } = useRun(onStatus, onSaved);
  const existing = rows.find((r) => r.key === HOME_SETTING_KEY) ?? null;
  const [form, setForm] = useState<HomeContent>(() => parseHomeContent(existing?.value));

  const set = <S extends keyof HomeContent, K extends keyof HomeContent[S]>(s: S, k: K, v: HomeContent[S][K]) =>
    setForm((f) => ({ ...f, [s]: { ...f[s], [k]: v } }));

  const text = <S extends keyof HomeContent>(s: S, k: keyof HomeContent[S] & string, label: string, hint?: string) => (
    <Field label={label} hint={hint}>
      <input
        value={String(form[s][k] as unknown as string)}
        onChange={(e) => set(s, k, e.target.value as HomeContent[S][typeof k])}
        className={inputCls}
      />
    </Field>
  );

  const heading = (t: string) => <p className="meta-mono border-t border-[color:var(--theme-border)] pt-4 text-ink/60">{t}</p>;

  return (
    <div className="space-y-3">
      <p className="text-xs text-ink/60">
        Edits the Main Hub home page. Empty fields fall back to the built-in text. Links must start with / or https://.
        Flagship event and secretariat members come from Events and the Secretariat list.
      </p>

      <p className="meta-mono text-ink/60">Hero</p>
      {text("hero", "eyebrow", "Eyebrow")}
      {text("hero", "line1", "Headline line 1 (white)")}
      {text("hero", "line2", "Headline line 2 (blue)")}
      {text("hero", "line3", "Headline line 3 (green)")}
      <Field label="Intro paragraph">
        <textarea
          value={form.hero.body}
          onChange={(e) => set("hero", "body", e.target.value)}
          rows={4}
          className={inputCls}
        />
      </Field>
      <div className="grid grid-cols-2 gap-2">
        {text("hero", "primary_label", "Primary button")}
        {text("hero", "primary_href", "Primary link")}
        {text("hero", "secondary_label", "Secondary button")}
        {text("hero", "secondary_href", "Secondary link")}
      </div>

      {heading("Flagship band")}
      {text("flagship", "cta_label", "Button label")}
      <Field label="Text when no upcoming flagship" hint="Shown when no published MUN is upcoming.">
        <textarea
          value={form.flagship.empty_text}
          onChange={(e) => set("flagship", "empty_text", e.target.value)}
          rows={3}
          className={inputCls}
        />
      </Field>

      {heading("Secretariat band")}
      {text("secretariat", "eyebrow", "Eyebrow", "Update the term here each year.")}
      {text("secretariat", "heading", "Heading")}
      {text("secretariat", "button_label", "Button label")}
      <Field
        label="Members shown"
        hint="Published executive members with no event, in the Order set in the Secretariat list."
      >
        <input
          type="number"
          min={1}
          max={12}
          value={form.secretariat.limit}
          onChange={(e) => set("secretariat", "limit", Number(e.target.value))}
          className={inputCls}
        />
      </Field>

      {heading("Campus band")}
      {text("campus", "eyebrow", "Eyebrow")}
      {text("campus", "heading", "Heading")}
      <Field label="Address">
        <textarea
          value={form.campus.address}
          onChange={(e) => set("campus", "address", e.target.value)}
          rows={2}
          className={inputCls}
        />
      </Field>
      <div className="grid grid-cols-2 gap-2">
        {text("campus", "transit_label", "Transit label")}
        {text("campus", "transit_value", "Transit text")}
        {text("campus", "maps_button_label", "Maps button")}
        {text("campus", "maps_url", "Maps link")}
      </div>
      {text("campus", "map_embed_url", "Map embed URL", "From the map provider's Share > Embed option (https only).")}

      <Btn
        variant="primary"
        disabled={pending}
        onClick={() =>
          run(
            () =>
              saveSetting({
                id: existing?.id,
                key: HOME_SETTING_KEY,
                valueJson: JSON.stringify(form),
                description: "Main Hub home page copy",
                is_public: true,
              }),
            "Home page saved.",
          )
        }
      >
        <Save size={13} aria-hidden="true" />
        Save home page
      </Btn>
      {existing && (
        <Btn
          variant="danger"
          disabled={pending}
          className="ml-2"
          onClick={() => {
            if (!window.confirm("Delete the saved home page text and go back to the built-in defaults?")) return;
            run(() => deleteSetting(existing.id), "Home page text deleted. Defaults restored.", () =>
              setForm(parseHomeContent(undefined)),
            );
          }}
        >
          <Trash2 size={13} aria-hidden="true" />
          Delete saved copy
        </Btn>
      )}
    </div>
  );
}

/* ---------------------------------- menu ---------------------------------- */

function MenuEditor({ rows, onStatus, onSaved }: SectionProps<SocietySetting>) {
  const { pending, run } = useRun(onStatus, onSaved);
  const existing = rows.find((r) => r.key === NAV_SETTING_KEY) ?? null;
  const [form, setForm] = useState<NavConfig>(() => parseNavConfig(existing?.value));

  const patch = (i: number, p: Partial<NavConfig["modules"][number]>) =>
    setForm((f) => ({ ...f, modules: f.modules.map((m, j) => (j === i ? { ...m, ...p } : m)) }));
  const move = (i: number, d: -1 | 1) =>
    setForm((f) => {
      const modules = [...f.modules];
      const k = i + d;
      if (k < 0 || k >= modules.length) return f;
      [modules[i], modules[k]] = [modules[k], modules[i]];
      return { ...f, modules };
    });

  return (
    <div className="space-y-3">
      <p className="text-xs text-ink/60">
        Edits the main menu on the public hub. Links must start with / or https://. Leave a column&apos;s sublinks empty
        to keep the automatic ones (events, resources and secretariat tiers).
      </p>

      {form.modules.map((m, i) => (
        <div key={m.id} className="space-y-2 border border-[color:var(--theme-border)] bg-card p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="meta-mono text-ink/60">
              Column {i + 1} · {isBuiltInNavId(m.id) ? m.id : "custom"}
            </p>
            <div className="flex items-center gap-1">
              <Btn aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}>
                <ArrowUp size={12} aria-hidden="true" />
              </Btn>
              <Btn aria-label="Move down" disabled={i === form.modules.length - 1} onClick={() => move(i, 1)}>
                <ArrowDown size={12} aria-hidden="true" />
              </Btn>
              <Btn
                variant="danger"
                aria-label="Delete column"
                onClick={() => {
                  if (window.confirm(`Remove the "${m.label}" column from the menu?`)) {
                    setForm((f) => ({ ...f, modules: f.modules.filter((_, j) => j !== i) }));
                  }
                }}
              >
                <Trash2 size={12} aria-hidden="true" />
              </Btn>
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs text-ink/70">
            <input type="checkbox" checked={m.visible} onChange={(e) => patch(i, { visible: e.target.checked })} />
            Show in menu
          </label>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Label">
              <input value={m.label} onChange={(e) => patch(i, { label: e.target.value })} className={inputCls} />
            </Field>
            <Field label="Link">
              <input value={m.href} onChange={(e) => patch(i, { href: e.target.value })} className={inputCls} />
            </Field>
          </div>
          <p className="meta-mono text-ink/60">Custom sublinks ({m.sublinks.length}/{MAX_NAV_SUBLINKS})</p>
          {m.sublinks.map((s, k) => (
            <div key={k} className="grid grid-cols-[1fr_1fr_auto] items-end gap-2">
              <Field label="Label">
                <input
                  value={s.label}
                  onChange={(e) =>
                    patch(i, { sublinks: m.sublinks.map((x, j) => (j === k ? { ...x, label: e.target.value } : x)) })
                  }
                  className={inputCls}
                />
              </Field>
              <Field label="Link">
                <input
                  value={s.href}
                  onChange={(e) =>
                    patch(i, { sublinks: m.sublinks.map((x, j) => (j === k ? { ...x, href: e.target.value } : x)) })
                  }
                  className={inputCls}
                />
              </Field>
              <Btn
                variant="danger"
                aria-label="Remove sublink"
                onClick={() => patch(i, { sublinks: m.sublinks.filter((_, j) => j !== k) })}
              >
                <Trash2 size={12} aria-hidden="true" />
              </Btn>
            </div>
          ))}
          {m.sublinks.length < MAX_NAV_SUBLINKS && (
            <Btn onClick={() => patch(i, { sublinks: [...m.sublinks, { label: "", href: "/" }] })}>
              <Plus size={12} aria-hidden="true" />
              Add sublink
            </Btn>
          )}
        </div>
      ))}

      <Btn
        disabled={form.modules.length >= MAX_NAV_MODULES}
        onClick={() =>
          setForm((f) => ({
            ...f,
            modules: [
              ...f.modules,
              {
                id: `custom-${Math.random().toString(36).slice(2, 8)}`,
                label: "new link",
                href: "/",
                visible: true,
                sublinks: [],
              },
            ],
          }))
        }
      >
        <Plus size={12} aria-hidden="true" />
        Add column ({form.modules.length}/{MAX_NAV_MODULES})
      </Btn>

      <Field label="Register button label">
        <input
          value={form.register_label}
          onChange={(e) => setForm((f) => ({ ...f, register_label: e.target.value }))}
          className={inputCls}
        />
      </Field>

      <div className="flex gap-2">
        <Btn
          variant="primary"
          disabled={pending}
          onClick={() =>
            run(
              () =>
                saveSetting({
                  id: existing?.id,
                  key: NAV_SETTING_KEY,
                  valueJson: JSON.stringify(form),
                  description: "Main menu configuration",
                  is_public: true,
                }),
              "Menu saved.",
            )
          }
        >
          <Save size={13} aria-hidden="true" />
          Save menu
        </Btn>
        <Btn disabled={pending} onClick={() => setForm(parseNavConfig(DEFAULT_NAV))}>
          Reset to defaults
        </Btn>
        {existing && (
          <Btn
            variant="danger"
            disabled={pending}
            onClick={() => {
              if (!window.confirm("Delete the saved menu and go back to the built-in menu?")) return;
              run(() => deleteSetting(existing.id), "Saved menu deleted. Defaults restored.", () =>
                setForm(parseNavConfig(undefined)),
              );
            }}
          >
            <Trash2 size={13} aria-hidden="true" />
            Delete saved menu
          </Btn>
        )}
      </div>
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
            className="accent-primary"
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
        {row && (
          <Btn
            variant="danger"
            disabled={pending}
            className="ml-2"
            onClick={() => {
              if (window.confirm(`Delete the setting "${row.key}"? This cannot be undone.`)) {
                run(() => deleteSetting(row.id), "Setting deleted.", () => load(null));
              }
            }}
          >
            <Trash2 size={13} aria-hidden="true" />
            Delete
          </Btn>
        )}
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
            className="accent-primary"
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
            className="accent-primary"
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
