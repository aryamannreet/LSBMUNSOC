"use client";

import { useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type {
  IpcRole,
  PressArticle,
  PressArticleKind,
  PressArticleStatus,
} from "@/types/database";
import { Btn, inputClass } from "./ui";

export interface DeskAssignment {
  id: string;
  event_id: string;
  committee_id: string | null;
  role: IpcRole;
  journalist_name: string;
}

export interface DeskCommittee {
  id: string;
  event_id: string;
  name: string;
}

export type DeskArticle = Pick<
  PressArticle,
  "id" | "event_id" | "committee_id" | "title" | "excerpt" | "body" | "author_name" | "cover_image_url" | "kind" | "status" | "slug"
>;

interface Props {
  userId: string;
  assignments: DeskAssignment[];
  committees: DeskCommittee[];
  initialArticles: DeskArticle[];
}

function slugify(s: string): string {
  const base = s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/, "");
  return `${base || "article"}-${Math.random().toString(36).slice(2, 7)}`;
}

function validUrl(v: string): boolean {
  try {
    return ["http:", "https:"].includes(new URL(v).protocol);
  } catch {
    return false;
  }
}

export function PressDesk({ assignments, committees, initialArticles }: Props) {
  const supabase = useMemo(() => createClient(), []);
  const [articles, setArticles] = useState(initialArticles);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [committeeId, setCommitteeId] = useState(committees[0]?.id ?? "");
  const [kind, setKind] = useState<PressArticleKind>("article");
  const [title, setTitle] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [body, setBody] = useState("");
  const [author, setAuthor] = useState(assignments[0]?.journalist_name ?? "");
  const [cover, setCover] = useState("");
  const [status, setStatus] = useState<PressArticleStatus>("draft");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const committee = committees.find((c) => c.id === committeeId);
  // The most specific assignment for the chosen committee drives publish rights.
  const assignment =
    assignments.find((a) => a.event_id === committee?.event_id && a.committee_id === committeeId) ??
    assignments.find((a) => a.event_id === committee?.event_id && a.committee_id === null);
  const canPublish = assignment?.role === "editor";
  const committeeLabel = (id: string | null) => committees.find((c) => c.id === id)?.name ?? "—";

  function reset() {
    setEditingId(null);
    setTitle("");
    setExcerpt("");
    setBody("");
    setCover("");
    setKind("article");
    setStatus("draft");
  }

  function edit(a: DeskArticle) {
    setEditingId(a.id);
    setCommitteeId(a.committee_id ?? committees[0]?.id ?? "");
    setKind(a.kind);
    setTitle(a.title);
    setExcerpt(a.excerpt ?? "");
    setBody(a.body);
    setAuthor(a.author_name);
    setCover(a.cover_image_url ?? "");
    setStatus(a.status);
    setError(null);
    setNotice(null);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (!committee || !assignment) return setError("Pick one of your assigned committees.");
    if (status === "published" && !canPublish)
      return setError("Only editors on the press desk can publish. Submit for review instead.");
    const coverUrl = cover.trim();
    if (coverUrl && !validUrl(coverUrl)) return setError("The image URL must start with http:// or https://.");
    if (kind === "caricature" && !coverUrl) return setError("A caricature needs an image URL.");

    const payload = {
      event_id: committee.event_id,
      committee_id: committee.id,
      assignment_id: assignment.id,
      title: title.trim(),
      excerpt: excerpt.trim() || null,
      body: body.trim(),
      author_name: author.trim(),
      cover_image_url: coverUrl || null,
      kind,
      status,
      ...(status === "published" ? { published_at: new Date().toISOString() } : {}),
    };

    setBusy(true);
    const existing = editingId ? articles.find((a) => a.id === editingId) : null;
    const result = existing
      ? await supabase.from("press_articles").update(payload).eq("id", existing.id).select("*").single()
      : await supabase
          .from("press_articles")
          .insert({ ...payload, slug: slugify(payload.title) })
          .select("*")
          .single();
    setBusy(false);

    if (result.error || !result.data) {
      return setError(result.error?.message ?? "Could not save.");
    }
    const saved = result.data as DeskArticle;
    setArticles((prev) => (existing ? prev.map((a) => (a.id === saved.id ? saved : a)) : [saved, ...prev]));
    setNotice(
      status === "published" ? "Published." : status === "review" ? "Submitted for review." : "Draft saved.",
    );
    reset();
  }

  async function remove(a: DeskArticle) {
    if (!window.confirm(`Delete "${a.title}"? This cannot be undone.`)) return;
    setError(null);
    setNotice(null);
    const { data, error: err } = await supabase.from("press_articles").delete().eq("id", a.id).select("id");
    if (err) return setError(err.message);
    // RLS can silently match zero rows.
    if (!data || data.length === 0) return setError("You do not have permission to delete this piece.");
    setArticles((prev) => prev.filter((x) => x.id !== a.id));
    if (editingId === a.id) reset();
    setNotice("Deleted.");
  }

  return (
    <div className="space-y-8">
      <form onSubmit={save} className="surface-card space-y-4 p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-2xl font-normal text-primary">
            {editingId ? "Edit piece" : "New piece"}
          </h2>
          {editingId && (
            <Btn variant="ghost" onClick={reset}>
              Cancel edit
            </Btn>
          )}
        </div>
        <div className="accent-rule w-12" />

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="press-committee" className="meta-mono text-ink/60">Committee</label>
            <select
              id="press-committee"
              className={`${inputClass} mt-1`}
              value={committeeId}
              onChange={(e) => setCommitteeId(e.target.value)}
              disabled={!!editingId}
            >
              {committees.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="press-author" className="meta-mono text-ink/60">Byline</label>
            <input
              id="press-author"
              className={`${inputClass} mt-1`}
              value={author}
              maxLength={120}
              required
              onChange={(e) => setAuthor(e.target.value)}
            />
          </div>
        </div>

        <fieldset>
          <legend className="meta-mono mb-2 text-ink/60">Type</legend>
          <div className="flex">
            {(["article", "caricature"] as const).map((k) => (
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
                  name="press-kind"
                  value={k}
                  checked={kind === k}
                  onChange={() => setKind(k)}
                  className="sr-only"
                />
                {k === "article" ? "Article" : "Caricature"}
              </label>
            ))}
          </div>
        </fieldset>

        <div>
          <label htmlFor="press-title" className="meta-mono text-ink/60">Headline</label>
          <input
            id="press-title"
            className={`${inputClass} mt-1`}
            value={title}
            maxLength={160}
            required
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="press-excerpt" className="meta-mono text-ink/60">Standfirst (optional)</label>
          <input
            id="press-excerpt"
            className={`${inputClass} mt-1`}
            value={excerpt}
            maxLength={300}
            onChange={(e) => setExcerpt(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="press-cover" className="meta-mono text-ink/60">
            {kind === "caricature" ? "Image URL (required)" : "Cover image URL (optional)"}
          </label>
          <input
            id="press-cover"
            type="url"
            className={`${inputClass} mt-1`}
            value={cover}
            placeholder="https://…"
            onChange={(e) => setCover(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="press-body" className="meta-mono text-ink/60">
            {kind === "caricature" ? "Caption" : "Body (Markdown)"}
          </label>
          <textarea
            id="press-body"
            className={`${inputClass} mt-1 min-h-48`}
            value={body}
            maxLength={20000}
            required={kind === "article"}
            onChange={(e) => setBody(e.target.value)}
          />
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor="press-status" className="meta-mono text-ink/60">Status</label>
            <select
              id="press-status"
              className={`${inputClass} mt-1 w-auto`}
              value={status}
              onChange={(e) => setStatus(e.target.value as PressArticleStatus)}
            >
              <option value="draft">Draft</option>
              <option value="review">Submit for review</option>
              {canPublish && <option value="published">Publish</option>}
            </select>
          </div>
          <Btn type="submit" variant="primary" disabled={busy || !committee || !title.trim()}>
            {busy ? "Saving…" : editingId ? "Save changes" : "Save"}
          </Btn>
        </div>
        {!canPublish && (
          <p className="meta-mono text-ink/50">
            Publishing is limited to press-desk editors. Submitted pieces go to review.
          </p>
        )}
        {error && <p role="alert" className="text-sm text-ink">{error}</p>}
        {notice && <p role="status" className="text-sm text-primary">{notice}</p>}
      </form>

      <section aria-labelledby="press-mine">
        <h2 id="press-mine" className="font-serif text-xl font-normal text-primary">Your pieces</h2>
        {articles.length === 0 ? (
          <p className="mt-3 text-sm text-ink/60">Nothing yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-hairline border-hairline bg-card">
            {articles.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="meta-mono text-ink/60">
                    {a.kind} · {committeeLabel(a.committee_id)} · {a.status}
                  </p>
                  <p className="truncate text-sm font-medium">{a.title}</p>
                </div>
                {(a.status !== "published" || canPublish) && (
                  <>
                    <Btn onClick={() => edit(a)}>Edit</Btn>
                    <Btn variant="ghost" onClick={() => void remove(a)}>
                      Delete
                    </Btn>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
