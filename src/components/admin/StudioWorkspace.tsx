"use client";

import { useEffect, useMemo, useState, useTransition, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Plus,
  RotateCcw,
  Save,
  Trash2,
} from "lucide-react";
import {
  cloneCommittee,
  cloneEvent,
  createCommittee,
  createEvent,
  createPage,
  deleteCommittee,
  deleteEvent,
  deletePage,
  renderPreview,
  savePage,
} from "@/app/actions/studio";
import { FieldsForm } from "@/components/admin/studio/FieldsForm";
import { GlobalPanel, type GlobalSection } from "@/components/admin/studio/GlobalPanel";
import { Btn, EASE, Field, IconBtn, inputCls } from "@/components/admin/studio/ui";
import {
  BLOCK_DEFS,
  BLOCK_DEF_BY_TYPE,
  HEX_COLOR,
  SLUG_PATTERN,
  newBlock,
  type StudioData,
} from "@/lib/studio";
import type { BlockConfig, BlockStyle, BlockType, EventPage, ThemeTokens } from "@/types/database";

interface PageDraft {
  title: string;
  slug: string;
  is_published: boolean;
  blocks: BlockConfig[];
  theme_override: Partial<ThemeTokens> | null;
}

type Selection = { kind: "page"; id: string } | { kind: "global"; section: GlobalSection };
type Tab = "blocks" | "block" | "theme" | "page";
type Dialog =
  | { kind: "page" }
  | { kind: "event" }
  | { kind: "committee" }
  | { kind: "cloneEvent"; eventId: string }
  | { kind: "cloneCommittee"; committeeId: string };

const toDraft = (p: EventPage): PageDraft => ({
  title: p.title,
  slug: p.slug,
  is_published: p.is_published,
  blocks: Array.isArray(p.blocks) ? p.blocks : [],
  theme_override: p.theme_override,
});

const GLOBAL_ROUTE: Record<GlobalSection, string> = {
  home: "/",
  menu: "/",
  settings: "/",
  secretariat: "/secretariat",
  resources: "/resources",
};

const GLOBAL_LABEL: Record<GlobalSection, string> = {
  home: "Home page",
  menu: "Menu",
  settings: "Settings",
  secretariat: "Secretariat",
  resources: "Resources",
};

const TAB_LABEL: Record<Tab, string> = { blocks: "Blocks", block: "Edit", theme: "Theme", page: "Page" };

const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const THEME_FIELDS: { key: "primary_color" | "accent_color" | "bg_color" | "text_color"; label: string }[] = [
  { key: "primary_color", label: "Primary" },
  { key: "accent_color", label: "Accent (rules, dots)" },
  { key: "bg_color", label: "Background" },
  { key: "text_color", label: "Text" },
];

export default function StudioWorkspace({ data: serverData }: { data: StudioData }) {
  const router = useRouter();
  const [saving, startSaving] = useTransition();
  const [busy, startBusy] = useTransition();

  const [drafts, setDrafts] = useState<Record<string, PageDraft>>({});
  const [saved, setSaved] = useState<Record<string, PageDraft>>({});
  const [created, setCreated] = useState<EventPage[]>([]);
  const [deleted, setDeleted] = useState<string[]>([]);
  // Ids removed this session: hidden immediately, and gone for good once the server data refreshes.
  const [goneEvents, setGoneEvents] = useState<string[]>([]);
  const [goneCommittees, setGoneCommittees] = useState<string[]>([]);
  const [tab, setTab] = useState<Tab>("blocks");
  const [blockId, setBlockId] = useState<string | null>(null);
  const [addType, setAddType] = useState<BlockType>("hero_block");
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [status, setStatus] = useState("");
  const [globalNonce, setGlobalNonce] = useState(0);
  const [preview, setPreview] = useState<{ key: string; node: ReactNode; error: string | null }>({
    key: "",
    node: null,
    error: null,
  });

  const data = useMemo<StudioData>(
    () => ({
      ...serverData,
      events: serverData.events.filter((e) => !goneEvents.includes(e.id)),
      committees: serverData.committees.filter(
        (c) => !goneCommittees.includes(c.id) && !goneEvents.includes(c.event_id),
      ),
    }),
    [serverData, goneEvents, goneCommittees],
  );

  const pages = useMemo(() => {
    const seen = new Set<string>();
    return [...serverData.pages, ...created].filter((p) => {
      if (seen.has(p.id) || deleted.includes(p.id)) return false;
      if (goneEvents.includes(p.event_id)) return false;
      if (p.committee_id && goneCommittees.includes(p.committee_id)) return false;
      seen.add(p.id);
      return true;
    });
  }, [serverData.pages, created, deleted, goneEvents, goneCommittees]);

  const [sel, setSel] = useState<Selection | null>(() => {
    const home = serverData.pages.find((p) => p.kind === "event_home") ?? serverData.pages[0];
    if (home) return { kind: "page", id: home.id };
    return serverData.isSuperAdmin ? { kind: "global", section: "home" } : null;
  });

  const baseOf = (p: EventPage) => saved[p.id] ?? toDraft(p);
  const draftOf = (p: EventPage) => drafts[p.id] ?? baseOf(p);
  const isDirty = (p: EventPage) =>
    drafts[p.id] !== undefined && JSON.stringify(drafts[p.id]) !== JSON.stringify(baseOf(p));
  const anyDirty = pages.some(isDirty);

  const page = sel?.kind === "page" ? (pages.find((p) => p.id === sel.id) ?? null) : null;
  const draft = page ? draftOf(page) : null;
  const event = page ? data.events.find((e) => e.id === page.event_id) : undefined;
  const committee = page?.committee_id ? data.committees.find((c) => c.id === page.committee_id) : undefined;
  const eventCommittees = event ? data.committees.filter((c) => c.event_id === event.id) : [];
  const selectedBlock = draft?.blocks.find((b) => b.id === blockId) ?? null;

  /* Warn before leaving with unsaved edits. */
  useEffect(() => {
    if (!anyDirty) return;
    const handler = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [anyDirty]);

  /* Debounced server-rendered preview of the unsaved draft. */
  const previewKey = page && draft
    ? JSON.stringify({
        eventId: page.event_id,
        committeeId: page.committee_id,
        blocks: draft.blocks,
        themeOverride: draft.theme_override,
      })
    : "";
  useEffect(() => {
    if (!previewKey) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      const res = await renderPreview(JSON.parse(previewKey));
      if (cancelled) return;
      setPreview({ key: previewKey, node: res.ok ? res.node : null, error: res.ok ? null : res.error });
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [previewKey]);
  const previewPending = previewKey !== "" && preview.key !== previewKey;

  /* ------------------------------ draft edits ------------------------------ */

  function patch(next: Partial<PageDraft>) {
    if (!page || !draft) return;
    setDrafts((d) => ({ ...d, [page.id]: { ...draft, ...next } }));
  }
  const setBlocks = (blocks: BlockConfig[]) => patch({ blocks });
  const updateBlock = (id: string, fn: (b: BlockConfig) => BlockConfig) =>
    draft && setBlocks(draft.blocks.map((b) => (b.id === id ? fn(b) : b)));

  function moveBlock(i: number, d: -1 | 1) {
    if (!draft) return;
    const next = [...draft.blocks];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    setBlocks(next);
  }
  function duplicateBlock(i: number) {
    if (!draft) return;
    const src = draft.blocks[i];
    const copy = { ...structuredClone(src), id: crypto.randomUUID() } as BlockConfig;
    const next = [...draft.blocks];
    next.splice(i + 1, 0, copy);
    setBlocks(next);
    setBlockId(copy.id);
  }
  function addBlock() {
    if (!draft) return;
    const b = newBlock(addType);
    setBlocks([...draft.blocks, b]);
    setBlockId(b.id);
    setTab("block");
  }

  function discard() {
    if (!page) return;
    setDrafts((d) => {
      const next = { ...d };
      delete next[page.id];
      return next;
    });
  }

  function save() {
    if (!page || !draft) return;
    const snapshot = draft;
    const id = page.id;
    setStatus("Saving");
    startSaving(async () => {
      const res = await savePage({
        pageId: id,
        title: snapshot.title,
        slug: snapshot.slug,
        is_published: snapshot.is_published,
        blocks: snapshot.blocks,
        themeOverride: snapshot.theme_override,
      });
      if (!res.ok) {
        setStatus(res.error);
        return;
      }
      setSaved((s) => ({ ...s, [id]: snapshot }));
      setDrafts((d) => {
        const next = { ...d };
        delete next[id];
        return next;
      });
      setStatus("Saved. Public pages were revalidated.");
      router.refresh();
    });
  }

  function removeEvent(id: string, name: string) {
    const msg = `Delete the conference "${name}" and EVERYTHING in it: all its pages, committees, applications, allotments, press and live data? This cannot be undone.`;
    if (!window.confirm(msg)) return;
    startBusy(async () => {
      const res = await deleteEvent(id);
      if (!res.ok) return setStatus(res.error);
      setGoneEvents((g) => [...g, id]);
      setStatus(`Deleted "${name}" and everything in it.`);
      router.refresh();
    });
  }

  function removeCommittee(id: string, name: string) {
    const msg = `Delete the committee "${name}", its page and its live data? This cannot be undone.`;
    if (!window.confirm(msg)) return;
    startBusy(async () => {
      const res = await deleteCommittee(id);
      if (!res.ok) return setStatus(res.error);
      setGoneCommittees((g) => [...g, id]);
      setStatus(`Deleted "${name}".`);
      router.refresh();
    });
  }

  function select(next: Selection) {
    setSel(next);
    setBlockId(null);
    setTab(next.kind === "page" ? "blocks" : "page");
  }

  /* ------------------------------- rendering ------------------------------- */

  const liveHref =
    page && event && event.status !== "draft" && draft?.is_published
      ? committee
        ? `/events/${event.slug}/committees/${committee.slug}`
        : page.slug === "home"
          ? `/events/${event.slug}`
          : `/events/${event.slug}/${draft.slug}`
      : null;

  const tree = (
    <nav aria-label="Page tree" className="space-y-5 p-3 text-sm">
      <Link
        href="/admin"
        className="meta-mono hidden items-center gap-1.5 px-2 text-ink/55 transition-colors hover:text-primary lg:flex"
      >
        <ArrowLeft size={12} aria-hidden="true" />
        Back to overview
      </Link>
      {data.isSuperAdmin && (
        <TreeGroup label="Global Society">
          {(["home", "menu", "secretariat", "resources", "settings"] as const).map((section) => (
            <TreeItem
              key={section}
              active={sel?.kind === "global" && sel.section === section}
              onClick={() => select({ kind: "global", section })}
            >
              {GLOBAL_LABEL[section]}
            </TreeItem>
          ))}
        </TreeGroup>
      )}

      <TreeGroup label="Event Homes">
        {data.events.map((e) => {
          const home = pages.find((p) => p.event_id === e.id && p.kind === "event_home");
          return (
            <div key={e.id} className="flex items-center gap-1">
              <div className="min-w-0 flex-1">
                {home ? (
                  <TreeItem
                    active={sel?.kind === "page" && sel.id === home.id}
                    dirty={isDirty(home)}
                    onClick={() => select({ kind: "page", id: home.id })}
                  >
                    {e.name}
                    <span className="meta-mono ml-2 text-ink/45">{e.status}</span>
                  </TreeItem>
                ) : (
                  <div className="flex items-center justify-between gap-1 px-2 py-1.5 text-ink/50">
                    <span className="truncate">{e.name} (no home page)</span>
                    <IconBtn
                      label={`Create home page for ${e.name}`}
                      disabled={busy}
                      onClick={() =>
                        startBusy(async () => {
                          const res = await createPage({ eventId: e.id, kind: "event_home" });
                          if (!res.ok) return setStatus(res.error);
                          setCreated((x) => [...x, res.page]);
                          select({ kind: "page", id: res.page.id });
                          setStatus(`Created home page for ${e.name}.`);
                          router.refresh();
                        })
                      }
                    >
                      <Plus size={13} />
                    </IconBtn>
                  </div>
                )}
              </div>
              {data.isSuperAdmin && (
                <>
                  <IconBtn label={`Clone ${e.name}`} onClick={() => setDialog({ kind: "cloneEvent", eventId: e.id })}>
                    <Copy size={13} />
                  </IconBtn>
                  <IconBtn label={`Delete ${e.name}`} disabled={busy} onClick={() => removeEvent(e.id, e.name)}>
                    <Trash2 size={13} />
                  </IconBtn>
                </>
              )}
            </div>
          );
        })}
        {data.isSuperAdmin && (
          <Btn className="mt-1 w-full" onClick={() => setDialog({ kind: "event" })}>
            <Plus size={13} aria-hidden="true" />
            New Event Home
          </Btn>
        )}
      </TreeGroup>

      <TreeGroup label="Committee Pages">
        {data.events.map((e) => {
          const list = data.committees.filter((c) => c.event_id === e.id);
          if (list.length === 0) return null;
          return (
            <div key={e.id} className="mb-2">
              <p className="px-2 py-1 text-xs font-semibold text-ink/60">{e.name}</p>
              {list.map((c) => {
                const cp = pages.find((p) => p.committee_id === c.id);
                return (
                  <div key={c.id} className="flex items-center gap-1">
                    <div className="min-w-0 flex-1">
                      {cp ? (
                        <TreeItem
                          active={sel?.kind === "page" && sel.id === cp.id}
                          dirty={isDirty(cp)}
                          onClick={() => select({ kind: "page", id: cp.id })}
                        >
                          {c.name}
                        </TreeItem>
                      ) : (
                        <span className="block truncate px-2 py-1.5 text-ink/50">{c.name}</span>
                      )}
                    </div>
                    {cp ? (
                      <IconBtn label={`Clone ${c.name}`} onClick={() => setDialog({ kind: "cloneCommittee", committeeId: c.id })}>
                        <Copy size={13} />
                      </IconBtn>
                    ) : (
                      <IconBtn
                        label={`Create page for ${c.name}`}
                        disabled={busy}
                        onClick={() =>
                          startBusy(async () => {
                            const res = await createPage({ eventId: e.id, kind: "committee", committeeId: c.id });
                            if (!res.ok) return setStatus(res.error);
                            setCreated((x) => [...x, res.page]);
                            select({ kind: "page", id: res.page.id });
                            setStatus(`Created a page for ${c.name}.`);
                          })
                        }
                      >
                        <Plus size={13} />
                      </IconBtn>
                    )}
                    <IconBtn label={`Delete ${c.name}`} disabled={busy} onClick={() => removeCommittee(c.id, c.name)}>
                      <Trash2 size={13} />
                    </IconBtn>
                  </div>
                );
              })}
            </div>
          );
        })}
        <Btn className="mt-1 w-full" disabled={data.events.length === 0} onClick={() => setDialog({ kind: "committee" })}>
          <Plus size={13} aria-hidden="true" />
          Add Committee Page
        </Btn>
      </TreeGroup>

      <TreeGroup label="Custom Sub-Pages">
        {data.events.map((e) => {
          const list = pages.filter((p) => p.event_id === e.id && p.kind === "custom");
          if (list.length === 0) return null;
          return (
            <div key={e.id} className="mb-2">
              <p className="px-2 py-1 text-xs font-semibold text-ink/60">{e.name}</p>
              {list.map((p) => (
                <TreeItem
                  key={p.id}
                  active={sel?.kind === "page" && sel.id === p.id}
                  dirty={isDirty(p)}
                  onClick={() => select({ kind: "page", id: p.id })}
                >
                  {draftOf(p).title}
                  {!draftOf(p).is_published && <span className="meta-mono ml-2 text-ink/45">draft</span>}
                </TreeItem>
              ))}
            </div>
          );
        })}
        <Btn className="mt-1 w-full" disabled={data.events.length === 0} onClick={() => setDialog({ kind: "page" })}>
          <Plus size={13} aria-hidden="true" />
          Add Custom Sub-Page
        </Btn>
      </TreeGroup>
    </nav>
  );

  const center = (
    <section aria-label="Live preview" className="flex min-h-[60vh] min-w-0 flex-col bg-[#F9F8F6]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[color:var(--theme-border)] bg-card px-3 py-2">
        <div className="min-w-0">
          <p className="meta-mono text-ink/50">
            {sel?.kind === "global" ? "Public site preview" : "Live preview"}
            {previewPending && " · updating"}
          </p>
          <p className="truncate font-serif text-lg font-normal text-primary">
            {draft ? draft.title : sel?.kind === "global" ? "Global Society" : "Select a page"}
            {page && isDirty(page) && <span className="ml-2 text-sm font-normal text-ink/50">unsaved</span>}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {liveHref && (
            <Link
              href={liveHref}
              target="_blank"
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary underline-offset-4 decoration-accent hover:underline"
            >
              View live <ExternalLink size={12} aria-hidden="true" />
            </Link>
          )}
          {page && (
            <>
              <Btn disabled={!isDirty(page) || saving} onClick={discard}>
                <RotateCcw size={13} aria-hidden="true" />
                Discard
              </Btn>
              <Btn variant="primary" disabled={!isDirty(page) || saving} onClick={save}>
                <Save size={13} aria-hidden="true" />
                {saving ? "Saving" : "Save"}
              </Btn>
            </>
          )}
        </div>
      </div>
      <div role="status" aria-live="polite">
        {status && (
          <p className="meta-mono flex items-center justify-between gap-3 border-b border-[color:var(--theme-border)] bg-card px-3 py-1.5 text-ink/70">
            <span className="flex items-center gap-2">
              <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
              {status}
            </span>
            <button type="button" onClick={() => setStatus("")} className="text-ink/45 hover:text-ink">
              Dismiss
            </button>
          </p>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-auto">
        {page && draft ? (
          <>
            {preview.error && (
              <p role="alert" className="m-3 border border-danger bg-card p-3 text-sm text-danger">
                Preview failed: {preview.error}
              </p>
            )}
            {blockId && /^[\w-]+$/.test(blockId) && (
              <style>{`[data-block-id="${blockId}"]{outline:2px solid #1565B4;outline-offset:-2px}`}</style>
            )}
            <div
              className={`transition-opacity duration-200 ${previewPending ? "opacity-60" : "opacity-100"}`}
              onClickCapture={(e) => {
                // The preview is for editing: links do nothing, blocks select.
                const target = e.target as HTMLElement;
                if (target.closest("a")) e.preventDefault();
                const el = target.closest<HTMLElement>("[data-block-id]");
                if (el?.dataset.blockId) {
                  setBlockId(el.dataset.blockId);
                  setTab("block");
                }
              }}
            >
              {preview.node ?? (
                <p className="meta-mono p-10 text-center text-ink/50">
                  {draft.blocks.length === 0 ? "No blocks yet. Add one from the inspector." : "Rendering preview"}
                </p>
              )}
              {draft.blocks.length === 0 && preview.node && (
                <p className="meta-mono p-10 text-center text-ink/50">No blocks yet. Add one from the inspector.</p>
              )}
            </div>
          </>
        ) : sel?.kind === "global" ? (
          <iframe
            key={`${sel.section}-${globalNonce}`}
            title="Public site preview"
            src={GLOBAL_ROUTE[sel.section]}
            className="h-full min-h-[70vh] w-full border-0 bg-card"
          />
        ) : (
          <p className="meta-mono p-10 text-center text-ink/50">Choose a page from the tree.</p>
        )}
      </div>
    </section>
  );

  const inspector = (
    <aside aria-label="Inspector" className="min-w-0 overflow-y-auto border-t border-[color:var(--theme-border)] lg:border-l lg:border-t-0">
      {sel?.kind === "global" ? (
        <div className="p-3">
          <p className="meta-mono mb-3 text-ink/60">Global · {sel.section}</p>
          <GlobalPanel
            section={sel.section}
            data={data}
            onStatus={setStatus}
            onSaved={() => setGlobalNonce((n) => n + 1)}
          />
        </div>
      ) : page && draft && event ? (
        <>
          <div role="tablist" aria-label="Inspector sections" className="sticky top-0 z-10 flex border-b border-[color:var(--theme-border)] bg-card">
            {(["blocks", "block", "theme", "page"] as const).map((t) => (
              <button
                key={t}
                role="tab"
                type="button"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={`meta-mono flex-1 border-b-2 px-2 py-2.5 transition-colors duration-200 ${
                  tab === t ? "border-primary text-primary" : "border-transparent text-ink/55 hover:text-ink"
                }`}
              >
                {TAB_LABEL[t]}
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={tab}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: EASE }}
              className="p-3"
            >
              {tab === "blocks" && (
                <div>
                  <ul className="space-y-1.5">
                    {draft.blocks.map((b, i) => {
                      const def = BLOCK_DEF_BY_TYPE[b.type];
                      const heading = (b.props as unknown as Record<string, unknown>).heading;
                      const hidden = b.visible === false;
                      return (
                        <li
                          key={b.id}
                          className={`flex items-center gap-1 border bg-card pl-2 ${
                            b.id === blockId ? "border-primary" : "border-[color:var(--theme-border)]"
                          }`}
                        >
                          <button
                            type="button"
                            className={`min-w-0 flex-1 py-2 text-left ${hidden ? "opacity-50" : ""}`}
                            onClick={() => {
                              setBlockId(b.id);
                              setTab("block");
                            }}
                          >
                            <span className="meta-mono block text-ink/50">{def?.label ?? b.type}</span>
                            <span className="block truncate text-sm">
                              {typeof heading === "string" && heading ? heading : "Untitled"}
                            </span>
                          </button>
                          <IconBtn label="Move up" disabled={i === 0} onClick={() => moveBlock(i, -1)}>
                            <ArrowUp size={13} />
                          </IconBtn>
                          <IconBtn label="Move down" disabled={i === draft.blocks.length - 1} onClick={() => moveBlock(i, 1)}>
                            <ArrowDown size={13} />
                          </IconBtn>
                          <IconBtn label="Duplicate block" onClick={() => duplicateBlock(i)}>
                            <Copy size={13} />
                          </IconBtn>
                          <IconBtn
                            label={hidden ? "Show block" : "Hide block"}
                            onClick={() => updateBlock(b.id, (x) => ({ ...x, visible: hidden ? true : false }) as BlockConfig)}
                          >
                            {hidden ? <EyeOff size={13} /> : <Eye size={13} />}
                          </IconBtn>
                          <IconBtn
                            label="Delete block"
                            onClick={() => {
                              setBlocks(draft.blocks.filter((x) => x.id !== b.id));
                              if (blockId === b.id) setBlockId(null);
                            }}
                          >
                            <Trash2 size={13} />
                          </IconBtn>
                        </li>
                      );
                    })}
                  </ul>
                  <div className="mt-4 flex gap-2">
                    <select
                      aria-label="Block type to add"
                      value={addType}
                      onChange={(e) => setAddType(e.target.value as BlockType)}
                      className={inputCls}
                    >
                      {BLOCK_DEFS.map((d) => (
                        <option key={d.type} value={d.type}>
                          {d.label}
                        </option>
                      ))}
                    </select>
                    <Btn variant="primary" onClick={addBlock}>
                      <Plus size={13} aria-hidden="true" />
                      Add
                    </Btn>
                  </div>
                </div>
              )}

              {tab === "block" &&
                (selectedBlock ? (
                  <BlockInspector
                    block={selectedBlock}
                    folder={event.slug}
                    committees={eventCommittees}
                    onChange={(fn) => updateBlock(selectedBlock.id, fn)}
                  />
                ) : (
                  <p className="text-sm text-ink/60">Select a block in the list or click one in the preview.</p>
                ))}

              {tab === "theme" && (
                <div className="space-y-4">
                  <p className="text-sm text-ink/70">
                    Overrides for this page only, layered over the {event.name} theme. Cleared tokens inherit.
                  </p>
                  {THEME_FIELDS.map(({ key, label }) => {
                    const override = draft.theme_override?.[key];
                    const inherited = event.theme?.[key];
                    const shown = override ?? inherited ?? "#000000";
                    const setToken = (v: string | undefined) => {
                      const next = { ...(draft.theme_override ?? {}) };
                      if (v === undefined) delete next[key];
                      else next[key] = v;
                      patch({ theme_override: Object.keys(next).length > 0 ? next : null });
                    };
                    return (
                      <ColorToken
                        key={key}
                        label={label}
                        value={shown}
                        overridden={override !== undefined}
                        inherited={inherited}
                        onChange={setToken}
                      />
                    );
                  })}
                  <Field label="Border style">
                    <select
                      value={draft.theme_override?.border_style ?? ""}
                      onChange={(e) => {
                        const next = { ...(draft.theme_override ?? {}) };
                        if (e.target.value) next.border_style = e.target.value as ThemeTokens["border_style"];
                        else delete next.border_style;
                        patch({ theme_override: Object.keys(next).length > 0 ? next : null });
                      }}
                      className={inputCls}
                    >
                      <option value="">Inherit ({event.theme?.border_style ?? "hairline"})</option>
                      <option value="hairline">Hairline</option>
                      <option value="solid">Solid</option>
                      <option value="none">None</option>
                    </select>
                  </Field>
                  <Btn disabled={!draft.theme_override} onClick={() => patch({ theme_override: null })}>
                    Clear all overrides
                  </Btn>
                </div>
              )}

              {tab === "page" && (
                <div className="space-y-3">
                  <Field label="Title">
                    <input value={draft.title} onChange={(e) => patch({ title: e.target.value })} className={inputCls} />
                  </Field>
                  <Field
                    label="Slug"
                    hint={page.kind === "custom" ? `/events/${event.slug}/${draft.slug}` : "Fixed for this page type."}
                  >
                    <input
                      value={draft.slug}
                      disabled={page.kind !== "custom"}
                      onChange={(e) => patch({ slug: e.target.value })}
                      className={`${inputCls} disabled:bg-canvas disabled:text-ink/50`}
                    />
                  </Field>
                  {page.kind === "custom" && draft.slug !== "" && !SLUG_PATTERN.test(draft.slug) && (
                    <p role="alert" className="text-xs text-danger">
                      Use lowercase letters, numbers and single hyphens.
                    </p>
                  )}
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={draft.is_published}
                      onChange={(e) => patch({ is_published: e.target.checked })}
                      className="accent-primary"
                    />
                    Published
                  </label>
                  {event.status === "draft" && (
                    <p className="text-xs text-ink/60">
                      This event is a draft, so no page is public until the event is published.
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2 border-t border-[color:var(--theme-border)] pt-3">
                    {page.kind === "committee" && committee && (
                      <Btn onClick={() => setDialog({ kind: "cloneCommittee", committeeId: committee.id })}>
                        <Copy size={13} aria-hidden="true" />
                        Clone committee
                      </Btn>
                    )}
                    {page.kind === "event_home" ? (
                      <Btn
                        variant="danger"
                        disabled={busy || !data.isSuperAdmin}
                        title={data.isSuperAdmin ? undefined : "Only super admins can delete a conference."}
                        onClick={() => removeEvent(event.id, event.name)}
                      >
                        <Trash2 size={13} aria-hidden="true" />
                        Delete conference
                      </Btn>
                    ) : page.kind === "committee" && committee ? (
                      <Btn variant="danger" disabled={busy} onClick={() => removeCommittee(committee.id, committee.name)}>
                        <Trash2 size={13} aria-hidden="true" />
                        Delete committee
                      </Btn>
                    ) : (
                      <Btn
                        variant="danger"
                        disabled={busy}
                        onClick={() => {
                          if (!window.confirm(`Delete "${draft.title}"? This cannot be undone.`)) return;
                          const id = page.id;
                          startBusy(async () => {
                            const res = await deletePage(id);
                            if (!res.ok) return setStatus(res.error);
                            setDeleted((d) => [...d, id]);
                            if (page.committee_id) setGoneCommittees((g) => [...g, page.committee_id as string]);
                            setSel(null);
                            setStatus("Page deleted.");
                            router.refresh();
                          });
                        }}
                      >
                        <Trash2 size={13} aria-hidden="true" />
                        Delete page
                      </Btn>
                    )}
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </>
      ) : (
        <p className="p-4 text-sm text-ink/60">Select a page to edit its blocks and theme.</p>
      )}
    </aside>
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className="grid min-h-[70vh] grid-cols-1 bg-card lg:h-dvh lg:min-h-[560px] lg:grid-cols-[250px_minmax(0,1fr)_380px]">
        <div className="overflow-y-auto border-b border-[color:var(--theme-border)] bg-card lg:border-b-0 lg:border-r">{tree}</div>
        {center}
        {inspector}
      </div>

      {dialog && (
        <StudioDialog
          dialog={dialog}
          data={data}
          defaultEventId={event?.id ?? data.events[0]?.id}
          onClose={() => setDialog(null)}
          onStatus={setStatus}
          onCreated={(p) => {
            setCreated((x) => [...x, p]);
            select({ kind: "page", id: p.id });
          }}
          onRefresh={() => router.refresh()}
        />
      )}
    </MotionConfig>
  );
}

/* -------------------------------------------------------------------------- */
/* Tree primitives                                                             */
/* -------------------------------------------------------------------------- */

function TreeGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p className="meta-mono mb-1.5 border-b border-[color:var(--theme-border)] pb-1.5 text-ink/55">{label}</p>
      {children}
    </div>
  );
}

function TreeItem({
  active,
  dirty,
  onClick,
  children,
}: {
  active: boolean;
  dirty?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={`flex w-full items-center justify-between gap-2 px-2 py-1.5 text-left transition-colors duration-200 ${
        active ? "bg-primary/5 font-semibold text-primary" : "text-ink hover:bg-primary/10"
      }`}
    >
      <span className="min-w-0 truncate">{children}</span>
      {dirty && <span aria-label="Unsaved changes" className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />}
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/* Block inspector                                                             */
/* -------------------------------------------------------------------------- */

function BlockInspector({
  block,
  folder,
  committees,
  onChange,
}: {
  block: BlockConfig;
  folder: string;
  committees: StudioData["committees"];
  onChange: (fn: (b: BlockConfig) => BlockConfig) => void;
}) {
  const def = BLOCK_DEF_BY_TYPE[block.type];
  const style: BlockStyle = block.style ?? {};
  const setStyle = (k: keyof BlockStyle, v: string) =>
    onChange((b) => {
      const next = { ...(b.style ?? {}) } as Record<string, string>;
      if (v) next[k] = v;
      else delete next[k];
      return { ...b, style: Object.keys(next).length > 0 ? next : undefined } as BlockConfig;
    });

  return (
    <div className="space-y-4">
      <p className="meta-mono text-ink/60">{def.label}</p>
      <div className="grid grid-cols-3 gap-2">
        <Field label="Layout">
          <select value={style.layout ?? ""} onChange={(e) => setStyle("layout", e.target.value)} className={inputCls}>
            <option value="">Default</option>
            <option value="1-col">1 col</option>
            <option value="2-col-split">2 col split</option>
            <option value="3-col-grid">3 col grid</option>
            <option value="asymmetric-broadsheet">Broadsheet</option>
          </select>
        </Field>
        <Field label="Spacing">
          <select value={style.spacing ?? ""} onChange={(e) => setStyle("spacing", e.target.value)} className={inputCls}>
            <option value="">Normal</option>
            <option value="compact">Compact</option>
            <option value="spacious">Spacious</option>
          </select>
        </Field>
        <Field label="Surface">
          <select
            value={style.background ?? ""}
            onChange={(e) => setStyle("background", e.target.value)}
            className={inputCls}
          >
            <option value="">Canvas</option>
            <option value="card">Card</option>
            <option value="tint">Tint</option>
          </select>
        </Field>
      </div>
      <FieldsForm
        key={block.id}
        fields={def.fields}
        value={block.props as unknown as Record<string, unknown>}
        ctx={{ folder, committees }}
        onChange={(props) => onChange((b) => ({ ...b, props }) as unknown as BlockConfig)}
      />
    </div>
  );
}

function ColorToken({
  label,
  value,
  overridden,
  inherited,
  onChange,
}: {
  label: string;
  value: string;
  overridden: boolean;
  inherited: string | undefined;
  onChange: (v: string | undefined) => void;
}) {
  const [text, setText] = useState(value);
  const [lastValue, setLastValue] = useState(value);
  // Re-sync the text box when the color changes from elsewhere (picker, clear).
  if (value !== lastValue) {
    setLastValue(value);
    setText(value);
  }
  const valid = HEX_COLOR.test(text);
  return (
    <div>
      <span className="meta-mono mb-1 block text-ink/60">
        {label}
        {!overridden && inherited && <span className="ml-2 normal-case text-ink/45">inherited</span>}
      </span>
      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-label={`${label} color`}
          value={HEX_COLOR.test(value) ? value : "#000000"}
          onChange={(e) => onChange(e.target.value)}
          className="h-8 w-10 cursor-pointer border border-[color:var(--theme-border)] bg-card p-0.5"
        />
        <input
          value={text}
          aria-invalid={!valid}
          onChange={(e) => {
            setText(e.target.value);
            if (HEX_COLOR.test(e.target.value)) onChange(e.target.value);
          }}
          className={`${inputCls} font-mono text-xs ${valid ? "" : "border-danger"}`}
        />
        <Btn disabled={!overridden} onClick={() => onChange(undefined)}>
          Inherit
        </Btn>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Create / clone dialog                                                       */
/* -------------------------------------------------------------------------- */

function StudioDialog({
  dialog,
  data,
  defaultEventId,
  onClose,
  onStatus,
  onCreated,
  onRefresh,
}: {
  dialog: Dialog;
  data: StudioData;
  defaultEventId: string | undefined;
  onClose: () => void;
  onStatus: (m: string) => void;
  onCreated: (p: EventPage) => void;
  onRefresh: () => void;
}) {
  const sourceEvent = dialog.kind === "cloneEvent" ? data.events.find((e) => e.id === dialog.eventId) : undefined;
  const sourceCommittee =
    dialog.kind === "cloneCommittee" ? data.committees.find((c) => c.id === dialog.committeeId) : undefined;

  const [name, setName] = useState(
    sourceEvent ? `${sourceEvent.name} (copy)` : sourceCommittee ? `${sourceCommittee.name} (copy)` : "",
  );
  const [slug, setSlug] = useState(
    sourceEvent ? `${sourceEvent.slug}-copy` : sourceCommittee ? `${sourceCommittee.slug}-copy` : "",
  );
  const isCreate = dialog.kind === "page" || dialog.kind === "event" || dialog.kind === "committee";
  const [touched, setTouched] = useState(!isCreate);
  const [eventId, setEventId] = useState(defaultEventId ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const title =
    dialog.kind === "page"
      ? "Add custom sub-page"
      : dialog.kind === "event"
        ? "Create event home"
        : dialog.kind === "committee"
          ? "Add committee page"
          : dialog.kind === "cloneEvent"
            ? "Clone event"
            : "Clone committee";

  function submit() {
    setError(null);
    start(async () => {
      if (dialog.kind === "page") {
        const res = await createPage({ eventId, kind: "custom", title: name, slug });
        if (!res.ok) return setError(res.error);
        onCreated(res.page);
        onStatus("Sub-page created as a draft. Publish it from the Page tab.");
      } else if (dialog.kind === "event") {
        const res = await createEvent({ name, slug });
        if (!res.ok) return setError(res.error);
        onCreated(res.page);
        onStatus(`Created event "${res.slug}" as a draft.`);
        onRefresh();
      } else if (dialog.kind === "committee") {
        const res = await createCommittee({ eventId, name, slug });
        if (!res.ok) return setError(res.error);
        onCreated(res.page);
        onStatus("Committee and page created.");
        onRefresh();
      } else if (dialog.kind === "cloneEvent") {
        const res = await cloneEvent({ eventId: dialog.eventId, name, slug });
        if (!res.ok) return setError(res.error);
        onStatus(`Cloned as a draft event "${res.slug}".`);
        onRefresh();
      } else {
        const res = await cloneCommittee({ committeeId: dialog.committeeId, name, slug });
        if (!res.ok) return setError(res.error);
        onStatus("Committee cloned.");
        onRefresh();
      }
      onClose();
    });
  }

  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-black/60 p-4" onClick={onClose}>
      <form
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.key === "Escape" && onClose()}
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="w-full max-w-md space-y-4 border border-[color:var(--theme-border)] bg-card p-6"
      >
        <h2 className="font-serif text-2xl font-normal text-primary">{title}</h2>
        <div className="h-0.5 w-12 bg-accent" />
        {(dialog.kind === "page" || dialog.kind === "committee") && (
          <Field label="Event">
            <select value={eventId} onChange={(e) => setEventId(e.target.value)} className={inputCls}>
              {data.events.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
            </select>
          </Field>
        )}
        <Field label={dialog.kind === "page" ? "Page title" : "Name"}>
          <input
            autoFocus
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (!touched) setSlug(slugify(e.target.value));
            }}
            className={inputCls}
          />
        </Field>
        <Field
          label="Slug"
          hint={dialog.kind === "cloneEvent" ? "Becomes /events/<slug>. The copy starts as a draft." : undefined}
        >
          <input
            value={slug}
            onChange={(e) => {
              setTouched(true);
              setSlug(e.target.value);
            }}
            className={`${inputCls} font-mono text-xs`}
          />
        </Field>
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Btn onClick={onClose}>Cancel</Btn>
          <Btn variant="primary" type="submit" disabled={pending || !name.trim() || !SLUG_PATTERN.test(slug)}>
            {pending ? "Working" : isCreate ? "Create" : "Clone"}
          </Btn>
        </div>
      </form>
    </div>
  );
}
