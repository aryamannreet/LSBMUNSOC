"use client";

import { useMemo, useState } from "react";
import { CRISIS_KIND_LABEL, CRISIS_KIND_SEVERITY, CRISIS_KINDS } from "@/lib/crisis";
import { createClient } from "@/lib/supabase/client";
import type { CrisisKind, CrisisUpdate } from "@/types/database";
import { Btn, inputClass } from "./ui";

interface Props {
  committeeId: string;
  userId: string;
  initial: CrisisUpdate[];
}

const timeFmt = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "UTC",
});

export function CrisisPublisher({ committeeId, userId, initial }: Props) {
  const supabase = useMemo(() => createClient(), []);
  const [updates, setUpdates] = useState(initial);
  const [kind, setKind] = useState<CrisisKind>("public_briefing");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function publish(e: React.FormEvent) {
    e.preventDefault();
    const t = title.trim();
    const b = body.trim();
    if (!t || !b) return;
    setBusy(true);
    setError(null);
    const { data, error: err } = await supabase
      .from("crisis_updates")
      .insert({
        committee_id: committeeId,
        title: t,
        body: b,
        kind,
        severity: CRISIS_KIND_SEVERITY[kind],
        is_public: isPublic,
        author_user_id: userId,
      })
      .select("*")
      .single();
    setBusy(false);
    if (err || !data) {
      setError(err?.message ?? "Could not publish the update.");
      return;
    }
    setUpdates((prev) => [data as CrisisUpdate, ...prev]);
    setTitle("");
    setBody("");
  }

  async function toggleVisibility(u: CrisisUpdate) {
    setError(null);
    const { error: err } = await supabase
      .from("crisis_updates")
      .update({ is_public: !u.is_public })
      .eq("id", u.id);
    if (err) return setError(err.message);
    setUpdates((prev) => prev.map((x) => (x.id === u.id ? { ...x, is_public: !u.is_public } : x)));
  }

  async function remove(u: CrisisUpdate) {
    if (!window.confirm(`Delete "${u.title}"? This cannot be undone.`)) return;
    setError(null);
    const { error: err } = await supabase.from("crisis_updates").delete().eq("id", u.id);
    if (err) return setError(err.message);
    setUpdates((prev) => prev.filter((x) => x.id !== u.id));
  }

  return (
    <div className="space-y-8">
      <form onSubmit={publish} className="surface-card space-y-4 p-5">
        <h2 className="font-serif text-2xl font-normal text-primary">Publish update</h2>
        <div className="accent-rule w-12" />

        <fieldset>
          <legend className="meta-mono mb-2 text-ink/60">Type</legend>
          <div className="flex flex-wrap">
            {CRISIS_KINDS.map((k) => (
              <label
                key={k}
                className={`meta-mono -ml-px cursor-pointer border px-3 py-2 first:ml-0 has-focus-visible:outline-2 ${
                  kind === k
                    ? "border-primary bg-primary text-on-primary"
                    : "border-hairline bg-card text-ink/70 hover:border-primary"
                }`}
              >
                <input
                  type="radio"
                  name="kind"
                  value={k}
                  checked={kind === k}
                  onChange={() => setKind(k)}
                  className="sr-only"
                />
                {CRISIS_KIND_LABEL[k]}
              </label>
            ))}
          </div>
        </fieldset>

        <div>
          <label htmlFor="crisis-title" className="meta-mono text-ink/60">Headline</label>
          <input
            id="crisis-title"
            className={`${inputClass} mt-1`}
            value={title}
            maxLength={160}
            required
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="crisis-body" className="meta-mono text-ink/60">Body</label>
          <textarea
            id="crisis-body"
            className={`${inputClass} mt-1 min-h-32`}
            value={body}
            maxLength={4000}
            required
            onChange={(e) => setBody(e.target.value)}
          />
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} />
          Visible to the public feed
        </label>
        {error && (
          <p role="alert" className="text-sm text-ink">
            {error}
          </p>
        )}
        <Btn type="submit" variant="primary" disabled={busy || !title.trim() || !body.trim()}>
          {busy ? "Publishing…" : isPublic ? "Publish live" : "Save privately"}
        </Btn>
      </form>

      <section aria-labelledby="crisis-history">
        <h2 id="crisis-history" className="font-serif text-xl font-normal text-primary">
          Published updates
        </h2>
        {updates.length === 0 ? (
          <p className="mt-3 text-sm text-ink/60">Nothing published yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-hairline border-hairline bg-card">
            {updates.map((u) => (
              <li key={u.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="meta-mono text-ink/60">
                    {CRISIS_KIND_LABEL[u.kind]} · {timeFmt.format(new Date(u.published_at))} UTC ·{" "}
                    {u.is_public ? "Public" : "Hidden"}
                  </p>
                  <p className="truncate text-sm font-medium">{u.title}</p>
                </div>
                <Btn onClick={() => void toggleVisibility(u)}>{u.is_public ? "Hide" : "Make public"}</Btn>
                <Btn variant="ghost" onClick={() => void remove(u)}>
                  Delete
                </Btn>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
