"use server";

import type { CSSProperties, ReactNode } from "react";
import { revalidatePath } from "next/cache";
import { BlockRenderer } from "@/components/blocks/BlockRenderer";
import { ThemeProvider } from "@/components/ThemeProvider";
import { canEditEvent, getStaffContext, type StaffContext } from "@/lib/admin";
import { mergeTheme } from "@/lib/events";
import {
  RESERVED_PAGE_SLUGS,
  SLUG_PATTERN,
  sanitizeBlocks,
  sanitizeThemeOverride,
  type ActionResult,
} from "@/lib/studio";
import { createClient } from "@/lib/supabase/server";
import type {
  BlockConfig,
  CommitteePortfolio,
  Event,
  EventPage,
  Json,
  PortfolioAllocation,
  ResourceCategory,
  SecretariatTier,
  ThemeTokens,
} from "@/types/database";

type Supabase = Awaited<ReturnType<typeof createClient>>;

const fail = (error: string) => ({ ok: false as const, error });
const NOT_ALLOWED = "You do not have permission to do that.";

async function staff(): Promise<{ supabase: Supabase; ctx: StaffContext } | null> {
  const supabase = await createClient();
  const ctx = await getStaffContext(supabase);
  return ctx ? { supabase, ctx } : null;
}

function pagePath(eventSlug: string, page: Pick<EventPage, "slug" | "kind">, committeeSlug?: string) {
  if (page.kind === "committee" && committeeSlug) return `/events/${eventSlug}/committees/${committeeSlug}`;
  return page.slug === "home" ? `/events/${eventSlug}` : `/events/${eventSlug}/${page.slug}`;
}

function revalidateEvent(eventSlug: string) {
  // The layout carries the sub-nav, so refreshing it covers every page of the event.
  revalidatePath(`/events/${eventSlug}`, "layout");
  revalidatePath("/conferences");
  revalidatePath("/sitemap.xml");
}

/* ------------------------------------------------------------------ */
/* Live preview                                                        */
/* ------------------------------------------------------------------ */

/**
 * Renders unsaved blocks through the real ThemeProvider + BlockRenderer on the
 * server, so data-backed blocks show live data. Nothing is written.
 */
export async function renderPreview(input: {
  eventId: string;
  committeeId: string | null;
  blocks: unknown;
  themeOverride: unknown;
}): Promise<ActionResult<{ node: ReactNode }>> {
  const s = await staff();
  if (!s || !canEditEvent(s.ctx, input.eventId)) return fail(NOT_ALLOWED);
  const blocks = sanitizeBlocks(input.blocks);
  if (!blocks) return fail("Some blocks are invalid.");

  const { data: event } = await s.supabase
    .from("events")
    .select("id, slug, theme")
    .eq("id", input.eventId)
    .maybeSingle();
  if (!event) return fail("Event not found.");

  // The admin shell is dark; reset the palette so the preview shows the public page as visitors see it.
  const publicPalette = {
    "--theme-card": "#ffffff",
    "--theme-border": "#e2e8f0",
    "--theme-primary": "#1565b4",
    "--theme-accent": "#689f38",
    "--theme-bg": "#f9f8f6",
    "--theme-text": "#0f172a",
  } as CSSProperties;
  const node = (
    <div style={publicPalette}>
      <ThemeProvider theme={mergeTheme(event.theme as ThemeTokens, sanitizeThemeOverride(input.themeOverride))}>
        <BlockRenderer
          blocks={blocks}
          context={{ eventId: event.id, eventSlug: event.slug, committeeId: input.committeeId }}
        />
      </ThemeProvider>
    </div>
  );
  return { ok: true, node };
}

/* ------------------------------------------------------------------ */
/* Pages                                                               */
/* ------------------------------------------------------------------ */

export async function savePage(input: {
  pageId: string;
  title: string;
  slug: string;
  is_published: boolean;
  blocks: unknown;
  themeOverride: unknown;
}): Promise<ActionResult<{ updated_at: string }>> {
  const s = await staff();
  if (!s) return fail("Sign in required.");

  const { data: page } = await s.supabase
    .from("event_pages")
    .select("id, event_id, slug, kind, committee_id")
    .eq("id", input.pageId)
    .maybeSingle();
  if (!page) return fail("Page not found.");
  if (!canEditEvent(s.ctx, page.event_id)) return fail(NOT_ALLOWED);

  const title = input.title.trim();
  if (!title) return fail("Title is required.");
  const blocks = sanitizeBlocks(input.blocks);
  if (!blocks) return fail("Some blocks are invalid, so nothing was saved.");

  // Only custom pages can change slug; home and committee pages are addressed by role.
  let slug = page.slug;
  if (page.kind === "custom" && input.slug !== page.slug) {
    if (!SLUG_PATTERN.test(input.slug) || RESERVED_PAGE_SLUGS.has(input.slug)) {
      return fail("Slug must be lowercase letters, numbers and hyphens, and not a reserved name.");
    }
    slug = input.slug;
  }

  const { data: updated, error } = await s.supabase
    .from("event_pages")
    .update({
      title,
      slug,
      blocks,
      theme_override: sanitizeThemeOverride(input.themeOverride),
      is_published: input.is_published,
    })
    .eq("id", page.id)
    .select("updated_at")
    .maybeSingle();
  if (error) return fail(error.code === "23505" ? "Another page already uses that slug." : error.message);
  if (!updated) return fail(NOT_ALLOWED);

  const { data: event } = await s.supabase.from("events").select("slug").eq("id", page.event_id).maybeSingle();
  if (event) {
    let committeeSlug: string | undefined;
    if (page.committee_id) {
      const { data: c } = await s.supabase
        .from("committee_portfolios")
        .select("slug")
        .eq("id", page.committee_id)
        .maybeSingle();
      committeeSlug = c?.slug;
    }
    revalidatePath(pagePath(event.slug, { slug, kind: page.kind }, committeeSlug));
    if (slug !== page.slug) revalidatePath(pagePath(event.slug, { slug: page.slug, kind: page.kind }));
    revalidateEvent(event.slug);
  }
  return { ok: true, updated_at: updated.updated_at };
}

export async function createPage(input: {
  eventId: string;
  kind: "custom" | "committee" | "event_home";
  title?: string;
  slug?: string;
  committeeId?: string;
}): Promise<ActionResult<{ page: EventPage }>> {
  const s = await staff();
  if (!s) return fail("Sign in required.");
  if (!canEditEvent(s.ctx, input.eventId)) return fail(NOT_ALLOWED);

  const { data: event } = await s.supabase.from("events").select("slug, name").eq("id", input.eventId).maybeSingle();
  if (!event) return fail("Event not found.");

  const { data: existing } = await s.supabase
    .from("event_pages")
    .select("sort_order")
    .eq("event_id", input.eventId)
    .order("sort_order", { ascending: false })
    .limit(1);
  const sort_order = (existing?.[0]?.sort_order ?? 0) + 1;

  let row: {
    title: string;
    slug: string;
    kind: "custom" | "committee" | "event_home";
    committee_id: string | null;
    blocks: BlockConfig[];
    is_published: boolean;
  };

  if (input.kind === "event_home") {
    row = {
      title: event.name,
      slug: "home",
      kind: "event_home",
      committee_id: null,
      is_published: true,
      blocks: [
        {
          id: crypto.randomUUID(),
          type: "hero_block",
          props: { variant: "asymmetric-broadsheet", heading: event.name },
        },
      ],
    };
  } else if (input.kind === "committee") {
    const { data: c } = await s.supabase
      .from("committee_portfolios")
      .select("id, name, slug, agenda, description")
      .eq("id", input.committeeId ?? "")
      .eq("event_id", input.eventId)
      .maybeSingle();
    if (!c) return fail("Committee not found.");
    row = {
      title: c.name,
      slug: `committee-${c.slug}`,
      kind: "committee",
      committee_id: c.id,
      is_published: true,
      blocks: [
        {
          id: crypto.randomUUID(),
          type: "hero_block",
          props: { variant: "minimal-dossier", heading: c.name, subheading: c.agenda ?? c.description ?? undefined },
        },
        {
          id: crypto.randomUUID(),
          type: "portfolio_or_country_matrix",
          props: { heading: "Portfolios", committee_id: c.id, show_allocation_status: true },
        },
      ],
    };
  } else {
    const title = (input.title ?? "").trim();
    const slug = (input.slug ?? "").trim();
    if (!title) return fail("Title is required.");
    if (!SLUG_PATTERN.test(slug) || RESERVED_PAGE_SLUGS.has(slug)) {
      return fail("Slug must be lowercase letters, numbers and hyphens, and not a reserved name.");
    }
    row = { title, slug, kind: "custom", committee_id: null, blocks: [], is_published: false };
  }

  const { data: page, error } = await s.supabase
    .from("event_pages")
    .insert({ ...row, event_id: input.eventId, sort_order })
    .select("*")
    .single();
  if (error) return fail(error.code === "23505" ? "A page with that slug already exists." : error.message);

  revalidateEvent(event.slug);
  return { ok: true, page: page as EventPage };
}

/** True when the delete really removed a row (RLS can silently match zero rows). */
type Deleted = { data: { id: string }[] | null; error: { message: string } | null };
const removed = (res: Deleted) => !res.error && (res.data?.length ?? 0) > 0;

function revalidateAll(eventSlug?: string) {
  if (eventSlug) revalidateEvent(eventSlug);
  revalidatePath("/", "layout");
  revalidatePath("/admin", "layout");
}

/** Deletes one page. A committee page takes its committee with it, so nothing is left behind. */
export async function deletePage(pageId: string): Promise<ActionResult> {
  const s = await staff();
  if (!s) return fail("Sign in required.");
  const { data: page } = await s.supabase
    .from("event_pages")
    .select("id, event_id, kind, committee_id")
    .eq("id", pageId)
    .maybeSingle();
  if (!page) return fail("Page not found.");
  if (!canEditEvent(s.ctx, page.event_id)) return fail(NOT_ALLOWED);

  const res = await s.supabase.from("event_pages").delete().eq("id", page.id).select("id");
  if (!removed(res)) return fail(res.error?.message ?? NOT_ALLOWED);

  // Committee pages: remove the committee too (cascades its sessions and crisis updates).
  if (page.kind === "committee" && page.committee_id) {
    const c = await s.supabase.from("committee_portfolios").delete().eq("id", page.committee_id).select("id");
    if (c.error) return fail(c.error.message);
  }

  const { data: event } = await s.supabase.from("events").select("slug").eq("id", page.event_id).maybeSingle();
  revalidateAll(event?.slug);
  return { ok: true };
}

/** Deletes a committee together with every page that points at it. */
export async function deleteCommittee(committeeId: string): Promise<ActionResult> {
  const s = await staff();
  if (!s) return fail("Sign in required.");
  const { data: committee } = await s.supabase
    .from("committee_portfolios")
    .select("id, event_id")
    .eq("id", committeeId)
    .maybeSingle();
  if (!committee) return fail("Committee not found.");
  if (!canEditEvent(s.ctx, committee.event_id)) return fail(NOT_ALLOWED);

  // event_pages.committee_id is ON DELETE SET NULL, so pages must be removed explicitly.
  const pages = await s.supabase.from("event_pages").delete().eq("committee_id", committee.id);
  if (pages.error) return fail(pages.error.message);
  const res = await s.supabase.from("committee_portfolios").delete().eq("id", committee.id).select("id");
  if (!removed(res)) return fail(res.error?.message ?? NOT_ALLOWED);

  const { data: event } = await s.supabase.from("events").select("slug").eq("id", committee.event_id).maybeSingle();
  revalidateAll(event?.slug);
  return { ok: true };
}

/** Deletes a whole conference: its pages, committees, applications, press and live data all cascade. Super admins only. */
export async function deleteEvent(eventId: string): Promise<ActionResult> {
  const s = await staff();
  if (!s) return fail("Sign in required.");
  if (!s.ctx.isSuperAdmin) return fail("Only super admins can delete an event.");
  const { data: event } = await s.supabase.from("events").select("id, slug").eq("id", eventId).maybeSingle();
  if (!event) return fail("Event not found.");

  const res = await s.supabase.from("events").delete().eq("id", event.id).select("id");
  if (!removed(res)) return fail(res.error?.message ?? NOT_ALLOWED);

  revalidateAll(event.slug);
  revalidatePath("/sitemap.xml");
  return { ok: true };
}

export async function createEvent(input: {
  name: string;
  slug: string;
}): Promise<ActionResult<{ page: EventPage; slug: string }>> {
  const s = await staff();
  if (!s) return fail("Sign in required.");
  if (!s.ctx.isSuperAdmin) return fail("Only super admins can create an event.");
  const name = input.name.trim();
  if (!name) return fail("Name is required.");
  if (!SLUG_PATTERN.test(input.slug)) return fail("Slug must be lowercase letters, numbers and hyphens.");

  const { data: created, error } = await s.supabase
    .from("events")
    .insert({
      slug: input.slug,
      name,
      type: "mun",
      status: "draft",
      registration_open: false,
      is_external: false,
      theme: {
        primary_color: "#0E2D4F",
        accent_color: "#689F38",
        bg_color: "#F9F8F6",
        text_color: "#0F172A",
        border_style: "hairline",
      },
    })
    .select("id, slug, name")
    .single();
  if (error) return fail(error.code === "23505" ? "An event with that slug already exists." : error.message);

  const { data: page, error: pErr } = await s.supabase
    .from("event_pages")
    .insert({
      event_id: created.id,
      slug: "home",
      title: name,
      kind: "event_home",
      committee_id: null,
      blocks: [
        {
          id: crypto.randomUUID(),
          type: "hero_block",
          props: { variant: "asymmetric-broadsheet", heading: name },
        },
      ],
      is_published: true,
      sort_order: 0,
    })
    .select("*")
    .single();
  if (pErr) {
    await s.supabase.from("events").delete().eq("id", created.id);
    return fail(pErr.message);
  }

  revalidateEvent(created.slug);
  revalidatePath("/", "layout");
  return { ok: true, page: page as EventPage, slug: created.slug };
}

export async function createCommittee(input: {
  eventId: string;
  name: string;
  slug: string;
}): Promise<ActionResult<{ page: EventPage }>> {
  const s = await staff();
  if (!s) return fail("Sign in required.");
  if (!canEditEvent(s.ctx, input.eventId)) return fail(NOT_ALLOWED);
  const name = input.name.trim();
  if (!name) return fail("Name is required.");
  if (!SLUG_PATTERN.test(input.slug)) return fail("Slug must be lowercase letters, numbers and hyphens.");

  const { data: event } = await s.supabase.from("events").select("slug").eq("id", input.eventId).maybeSingle();
  if (!event) return fail("Event not found.");

  const { data: existing } = await s.supabase
    .from("committee_portfolios")
    .select("sort_order")
    .eq("event_id", input.eventId)
    .order("sort_order", { ascending: false })
    .limit(1);
  const sort_order = (existing?.[0]?.sort_order ?? 0) + 1;

  const { data: committee, error } = await s.supabase
    .from("committee_portfolios")
    .insert({
      event_id: input.eventId,
      slug: input.slug,
      name,
      kind: "general",
      portfolios: [],
      live_status: "upcoming",
      sort_order,
    })
    .select("id, slug, name")
    .single();
  if (error) return fail(error.code === "23505" ? "A committee with that slug already exists." : error.message);

  const { data: page, error: pErr } = await s.supabase
    .from("event_pages")
    .insert({
      event_id: input.eventId,
      slug: `committee-${committee.slug}`,
      title: committee.name,
      kind: "committee",
      committee_id: committee.id,
      blocks: [
        {
          id: crypto.randomUUID(),
          type: "hero_block",
          props: { variant: "minimal-dossier", heading: committee.name },
        },
        {
          id: crypto.randomUUID(),
          type: "portfolio_or_country_matrix",
          props: { heading: "Portfolios", committee_id: committee.id, show_allocation_status: true },
        },
      ],
      is_published: true,
      sort_order,
    })
    .select("*")
    .single();
  if (pErr) {
    await s.supabase.from("committee_portfolios").delete().eq("id", committee.id);
    return fail(pErr.message);
  }

  revalidateEvent(event.slug);
  revalidatePath("/", "layout");
  return { ok: true, page: page as EventPage };
}

/* ------------------------------------------------------------------ */
/* Cloning                                                             */
/* ------------------------------------------------------------------ */

/** Replaces every old committee id inside a block array with its clone's id. */
function remapIds(blocks: BlockConfig[], idMap: Map<string, string>): BlockConfig[] {
  let json = JSON.stringify(blocks);
  for (const [from, to] of idMap) json = json.split(from).join(to);
  return JSON.parse(json) as BlockConfig[];
}

function cloneCommitteeRow(
  c: CommitteePortfolio,
  eventId: string,
  over: { name?: string; slug?: string; sort_order?: number },
) {
  const portfolios: PortfolioAllocation[] = (c.portfolios ?? []).map((p) => ({ name: p.name, status: "open" }));
  return {
    event_id: eventId,
    slug: over.slug ?? c.slug,
    name: over.name ?? c.name,
    abbreviation: c.abbreviation,
    kind: c.kind,
    agenda: c.agenda,
    description: c.description,
    capacity: c.capacity,
    portfolios,
    live_status: "upcoming" as const,
    sort_order: over.sort_order ?? c.sort_order,
  };
}

/** One-click clone: a draft copy of the event with its committees and pages. Super admins only. */
export async function cloneEvent(input: {
  eventId: string;
  name: string;
  slug: string;
}): Promise<ActionResult<{ slug: string }>> {
  const s = await staff();
  if (!s) return fail("Sign in required.");
  if (!s.ctx.isSuperAdmin) return fail("Only super admins can clone an event.");
  const name = input.name.trim();
  if (!name) return fail("Name is required.");
  if (!SLUG_PATTERN.test(input.slug)) return fail("Slug must be lowercase letters, numbers and hyphens.");

  const { data: src } = await s.supabase.from("events").select("*").eq("id", input.eventId).maybeSingle();
  if (!src) return fail("Event not found.");
  const source = src as Event;

  const { data: created, error } = await s.supabase
    .from("events")
    .insert({
      slug: input.slug,
      name,
      type: source.type,
      status: "draft",
      tagline: source.tagline,
      description: source.description,
      venue: source.venue,
      cover_image_url: source.cover_image_url,
      theme: source.theme,
      registration_open: false,
      enable_native_reg: source.enable_native_reg,
      enable_eb_apps: source.enable_eb_apps,
      is_external: false,
      external_url: null,
      created_by: s.ctx.userId,
    })
    .select("id, slug")
    .single();
  if (error) return fail(error.code === "23505" ? "That slug is already taken." : error.message);

  const undo = async (message: string) => {
    await s.supabase.from("events").delete().eq("id", created.id);
    return fail(`${message} The partial copy was removed.`);
  };

  const [{ data: committees }, { data: pages }] = await Promise.all([
    s.supabase.from("committee_portfolios").select("*").eq("event_id", source.id),
    s.supabase.from("event_pages").select("*").eq("event_id", source.id),
  ]);

  const idMap = new Map<string, string>();
  const srcCommittees = (committees ?? []) as CommitteePortfolio[];
  if (srcCommittees.length > 0) {
    const { data: inserted, error: cErr } = await s.supabase
      .from("committee_portfolios")
      .insert(srcCommittees.map((c) => cloneCommitteeRow(c, created.id, {})))
      .select("id, slug");
    if (cErr) return undo(cErr.message);
    for (const c of srcCommittees) {
      const match = (inserted ?? []).find((i) => i.slug === c.slug);
      if (match) idMap.set(c.id, match.id);
    }
  }

  const srcPages = (pages ?? []) as EventPage[];
  if (srcPages.length > 0) {
    const { error: pErr } = await s.supabase.from("event_pages").insert(
      srcPages.map((p) => ({
        event_id: created.id,
        slug: p.slug,
        title: p.title,
        kind: p.kind,
        committee_id: p.committee_id ? (idMap.get(p.committee_id) ?? null) : null,
        theme_override: p.theme_override,
        blocks: remapIds(p.blocks ?? [], idMap),
        is_published: p.is_published,
        sort_order: p.sort_order,
      })),
    );
    if (pErr) return undo(pErr.message);
  }

  revalidatePath("/conferences");
  revalidatePath("/sitemap.xml");
  return { ok: true, slug: created.slug };
}

/** Clones a committee (and its page) inside the same event. */
export async function cloneCommittee(input: {
  committeeId: string;
  name: string;
  slug: string;
}): Promise<ActionResult> {
  const s = await staff();
  if (!s) return fail("Sign in required.");
  const name = input.name.trim();
  if (!name) return fail("Name is required.");
  if (!SLUG_PATTERN.test(input.slug)) return fail("Slug must be lowercase letters, numbers and hyphens.");

  const { data: src } = await s.supabase
    .from("committee_portfolios")
    .select("*")
    .eq("id", input.committeeId)
    .maybeSingle();
  if (!src) return fail("Committee not found.");
  const source = src as CommitteePortfolio;
  if (!canEditEvent(s.ctx, source.event_id)) return fail(NOT_ALLOWED);

  const { data: last } = await s.supabase
    .from("committee_portfolios")
    .select("sort_order")
    .eq("event_id", source.event_id)
    .order("sort_order", { ascending: false })
    .limit(1);

  const { data: created, error } = await s.supabase
    .from("committee_portfolios")
    .insert(
      cloneCommitteeRow(source, source.event_id, {
        name,
        slug: input.slug,
        sort_order: (last?.[0]?.sort_order ?? 0) + 1,
      }),
    )
    .select("id")
    .single();
  if (error) return fail(error.code === "23505" ? "That slug is already used in this event." : error.message);

  const { data: page } = await s.supabase
    .from("event_pages")
    .select("*")
    .eq("committee_id", source.id)
    .maybeSingle();
  if (page) {
    const p = page as EventPage;
    const { error: pErr } = await s.supabase.from("event_pages").insert({
      event_id: source.event_id,
      slug: `committee-${input.slug}`,
      title: name,
      kind: "committee",
      committee_id: created.id,
      theme_override: p.theme_override,
      blocks: remapIds(p.blocks ?? [], new Map([[source.id, created.id]])),
      is_published: p.is_published,
      sort_order: p.sort_order + 1,
    });
    if (pErr) {
      await s.supabase.from("committee_portfolios").delete().eq("id", created.id);
      return fail(`${pErr.message} The partial copy was removed.`);
    }
  }

  const { data: event } = await s.supabase.from("events").select("slug").eq("id", source.event_id).maybeSingle();
  if (event) revalidateEvent(event.slug);
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Global society content (super admins; RLS enforces the same)        */
/* ------------------------------------------------------------------ */

async function superAdmin() {
  const s = await staff();
  return s?.ctx.isSuperAdmin ? s : null;
}

function revalidateGlobal() {
  // The menu lives in the (site) layout, so refresh every hub page.
  revalidatePath("/", "layout");
  revalidatePath("/");
  revalidatePath("/secretariat");
  revalidatePath("/resources");
}

export async function saveSetting(input: {
  id?: string;
  key: string;
  valueJson: string;
  description: string;
  is_public: boolean;
}): Promise<ActionResult> {
  const s = await superAdmin();
  if (!s) return fail(NOT_ALLOWED);
  let value: Json;
  try {
    value = JSON.parse(input.valueJson) as Json;
  } catch {
    return fail("Value must be valid JSON.");
  }
  const key = input.key.trim();
  if (!key) return fail("Key is required.");
  const fields = { key, value, description: input.description.trim() || null, is_public: input.is_public };
  const { error } = input.id
    ? await s.supabase.from("society_settings").update(fields).eq("id", input.id)
    : await s.supabase.from("society_settings").insert(fields);
  if (error) return fail(error.code === "23505" ? "That key already exists." : error.message);
  revalidateGlobal();
  return { ok: true };
}

export async function saveSecretariat(input: {
  id?: string;
  name: string;
  title: string;
  bio: string;
  grade: string;
  photo_url: string;
  tier: SecretariatTier;
  sort_order: number;
  is_published: boolean;
}): Promise<ActionResult> {
  const s = await superAdmin();
  if (!s) return fail(NOT_ALLOWED);
  if (!input.name.trim() || !input.title.trim()) return fail("Name and title are required.");
  const fields = {
    name: input.name.trim(),
    title: input.title.trim(),
    bio: input.bio.trim() || null,
    grade: input.grade.trim() || null,
    photo_url: input.photo_url.trim() || null,
    tier: input.tier === "head" ? ("head" as const) : ("executive" as const),
    sort_order: Number.isFinite(input.sort_order) ? input.sort_order : 0,
    is_published: input.is_published,
  };
  const { error } = input.id
    ? await s.supabase.from("secretariat").update(fields).eq("id", input.id)
    : await s.supabase.from("secretariat").insert({ ...fields, event_id: null });
  if (error) return fail(error.message);
  revalidateGlobal();
  return { ok: true };
}

export async function deleteSecretariat(id: string): Promise<ActionResult> {
  const s = await superAdmin();
  if (!s) return fail(NOT_ALLOWED);
  const res = await s.supabase.from("secretariat").delete().eq("id", id).select("id");
  if (!removed(res)) return fail(res.error?.message ?? NOT_ALLOWED);
  revalidateGlobal();
  return { ok: true };
}

export async function saveResource(input: {
  id?: string;
  title: string;
  description: string;
  category: ResourceCategory;
  doc_code: string;
  file_url: string;
  sort_order: number;
  is_public: boolean;
}): Promise<ActionResult> {
  const s = await superAdmin();
  if (!s) return fail(NOT_ALLOWED);
  if (!input.title.trim() || !input.file_url.trim()) return fail("Title and file are required.");
  if (!/^https?:\/\//i.test(input.file_url.trim())) return fail("File URL must start with http(s)://.");
  const fields = {
    title: input.title.trim(),
    description: input.description.trim() || null,
    category: input.category,
    doc_code: input.doc_code.trim() || null,
    file_url: input.file_url.trim(),
    sort_order: Number.isFinite(input.sort_order) ? input.sort_order : 0,
    is_public: input.is_public,
  };
  const { error } = input.id
    ? await s.supabase.from("resources").update(fields).eq("id", input.id)
    : await s.supabase.from("resources").insert({ ...fields, event_id: null });
  if (error) return fail(error.message);
  revalidateGlobal();
  return { ok: true };
}

export async function deleteResource(id: string): Promise<ActionResult> {
  const s = await superAdmin();
  if (!s) return fail(NOT_ALLOWED);
  const res = await s.supabase.from("resources").delete().eq("id", id).select("id");
  if (!removed(res)) return fail(res.error?.message ?? NOT_ALLOWED);
  revalidateGlobal();
  return { ok: true };
}

export async function deleteSetting(id: string): Promise<ActionResult> {
  const s = await superAdmin();
  if (!s) return fail(NOT_ALLOWED);
  const res = await s.supabase.from("society_settings").delete().eq("id", id).select("id");
  if (!removed(res)) return fail(res.error?.message ?? NOT_ALLOWED);
  revalidateGlobal();
  return { ok: true };
}
