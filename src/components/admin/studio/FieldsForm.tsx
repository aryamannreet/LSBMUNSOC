"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import type { FieldDef, StudioCommittee } from "@/lib/studio";
import { MediaField } from "./MediaField";
import { Btn, Field, IconBtn, inputCls } from "./ui";

export interface FormCtx {
  /** Storage folder for uploads. */
  folder: string;
  /** Committees of the event being edited. */
  committees: StudioCommittee[];
}

type Values = Record<string, unknown>;

function CsvField({ value, onCommit }: { value: string[]; onCommit: (v: string[]) => void }) {
  // Local draft so typing a trailing comma is not swallowed by re-parsing.
  const [draft, setDraft] = useState(value.join(", "));
  return (
    <input
      type="text"
      value={draft}
      className={inputCls}
      onChange={(e) => {
        setDraft(e.target.value);
        onCommit(
          e.target.value
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
        );
      }}
    />
  );
}

function blankItem(fields: FieldDef[]): Values {
  const item: Values = {};
  for (const f of fields) if (f.kind !== "list") item[f.key] = f.kind === "bool" ? false : "";
  return item;
}

interface Props {
  fields: FieldDef[];
  value: Values;
  onChange: (next: Values) => void;
  ctx: FormCtx;
}

/** Schema-driven editor for one block's props (recursive for list fields). */
export function FieldsForm({ fields, value, onChange, ctx }: Props) {
  const set = (key: string, v: unknown) => onChange({ ...value, [key]: v });

  return (
    <div className="space-y-3">
      {fields.map((f) => {
        const current = value[f.key];
        switch (f.kind) {
          case "text":
          case "url":
            return (
              <Field key={f.key} label={f.label} hint={f.hint}>
                <input
                  type="text"
                  value={typeof current === "string" ? current : ""}
                  onChange={(e) => set(f.key, e.target.value)}
                  className={inputCls}
                />
              </Field>
            );
          case "textarea":
          case "code":
            return (
              <Field key={f.key} label={f.label} hint={f.hint}>
                <textarea
                  value={typeof current === "string" ? current : ""}
                  onChange={(e) => set(f.key, e.target.value)}
                  rows={f.kind === "code" ? 8 : 4}
                  spellCheck={f.kind !== "code"}
                  className={`${inputCls} resize-y ${f.kind === "code" ? "font-mono text-xs" : ""}`}
                />
              </Field>
            );
          case "bool":
            return (
              <label key={f.key} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={current === true}
                  onChange={(e) => set(f.key, e.target.checked)}
                  className="accent-primary"
                />
                {f.label}
              </label>
            );
          case "select":
            return (
              <Field key={f.key} label={f.label}>
                <select
                  value={typeof current === "string" ? current : ""}
                  onChange={(e) => set(f.key, e.target.value)}
                  className={inputCls}
                >
                  {f.options.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </Field>
            );
          case "number":
            return (
              <Field key={f.key} label={f.label}>
                <select
                  value={typeof current === "number" ? String(current) : ""}
                  onChange={(e) => set(f.key, e.target.value ? Number(e.target.value) : undefined)}
                  className={inputCls}
                >
                  <option value="">Default</option>
                  {f.options.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </Field>
            );
          case "committee":
            return (
              <Field key={f.key} label={f.label}>
                <select
                  value={typeof current === "string" ? current : ""}
                  onChange={(e) => set(f.key, e.target.value || null)}
                  className={inputCls}
                >
                  <option value="">Event-wide / this page&apos;s committee</option>
                  {ctx.committees.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </Field>
            );
          case "csv":
            return (
              <Field key={f.key} label={f.label} hint={f.hint}>
                <CsvField
                  value={Array.isArray(current) ? (current as string[]) : []}
                  onCommit={(v) => set(f.key, v.length > 0 ? v : undefined)}
                />
              </Field>
            );
          case "media":
            return (
              <Field key={f.key} label={f.label}>
                <MediaField
                  value={typeof current === "string" ? current : ""}
                  onChange={(url) => set(f.key, url)}
                  accept={f.accept}
                  folder={ctx.folder}
                />
              </Field>
            );
          case "list": {
            const items = Array.isArray(current) ? (current as Values[]) : [];
            const move = (i: number, d: -1 | 1) => {
              const next = [...items];
              [next[i], next[i + d]] = [next[i + d], next[i]];
              set(f.key, next);
            };
            return (
              <fieldset key={f.key} className="border border-[color:var(--theme-border)] p-3">
                <legend className="meta-mono px-1 text-ink/60">{f.label}</legend>
                <div className="space-y-3">
                  {items.map((item, i) => (
                    <div key={i} className="border border-[color:var(--theme-border)] bg-canvas p-3">
                      <div className="mb-2 flex items-center justify-between">
                        <span className="meta-mono text-ink/60">
                          {f.itemLabel} {i + 1}
                        </span>
                        <div className="flex">
                          <IconBtn label="Move up" disabled={i === 0} onClick={() => move(i, -1)}>
                            <ArrowUp size={13} />
                          </IconBtn>
                          <IconBtn label="Move down" disabled={i === items.length - 1} onClick={() => move(i, 1)}>
                            <ArrowDown size={13} />
                          </IconBtn>
                          <IconBtn
                            label="Remove"
                            onClick={() => set(f.key, items.filter((_, j) => j !== i))}
                          >
                            <Trash2 size={13} />
                          </IconBtn>
                        </div>
                      </div>
                      <FieldsForm
                        fields={f.fields}
                        value={item}
                        ctx={ctx}
                        onChange={(nextItem) => set(f.key, items.map((it, j) => (j === i ? nextItem : it)))}
                      />
                    </div>
                  ))}
                  <Btn onClick={() => set(f.key, [...items, blankItem(f.fields)])}>
                    <Plus size={13} aria-hidden="true" />
                    Add {f.itemLabel.toLowerCase()}
                  </Btn>
                </div>
              </fieldset>
            );
          }
        }
      })}
    </div>
  );
}
