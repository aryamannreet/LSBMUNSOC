"use server";

import { revalidatePath } from "next/cache";
import { canManageEvent } from "@/lib/admin";
import { formPath, RESERVED_FORM_SLUGS, sanitizeFields, slugifyTitle } from "@/lib/forms";
import { createClient } from "@/lib/supabase/server";
import type { ApplicationFormKind } from "@/types/database";

type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };

async function manageable(eventSlug: string): Promise<
  | { ok: false; error: string }
  | { ok: true; supabase: Awaited<ReturnType<typeof createClient>>; event: { id: string; slug: string } }
> {
  const supabase = await createClient();
  const { data: event } = await supabase
    .from("events")
    .select("id, slug")
    .eq("slug", eventSlug)
    .maybeSingle();
  if (!event) return { ok: false, error: "Event not found." };
  const access = await canManageEvent(supabase, event.id);
  if (!access.signedIn) return { ok: false, error: "Sign in to manage forms." };
  if (!access.allowed) return { ok: false, error: "You do not have permission to do that." };
  return { ok: true, supabase, event };
}

/**
 * The public site and the insert policies still key off
 * events.enable_native_reg / enable_eb_apps, so keep them equal to "at least
 * one open form of that kind".
 */
async function syncEventFlags(
  supabase: Awaited<ReturnType<typeof createClient>>,
  eventId: string,
) {
  const { data } = await supabase
    .from("application_forms")
    .select("kind, is_open")
    .eq("event_id", eventId);
  const openKinds = new Set((data ?? []).filter((f) => f.is_open).map((f) => f.kind));
  await supabase
    .from("events")
    .update({
      enable_native_reg: openKinds.has("delegate"),
      enable_eb_apps: openKinds.has("eb"),
    })
    .eq("id", eventId);
}

function refresh(eventSlug: string) {
  revalidatePath(`/admin/events/${eventSlug}/forms`);
  revalidatePath(`/events/${eventSlug}`, "layout");
}

export async function createApplicationForm(input: {
  eventSlug: string;
  kind: ApplicationFormKind;
  title: string;
  intro?: string;
  fields?: unknown;
}): Promise<Result<{ path: string }>> {
  if (input.kind !== "delegate" && input.kind !== "eb") return { ok: false, error: "Pick a form type." };
  const title = input.title.trim();
  if (title.length < 3 || title.length > 120) {
    return { ok: false, error: "Give the form a title (3 to 120 characters)." };
  }
  const intro = input.intro?.trim() ?? "";
  if (intro.length > 1000) return { ok: false, error: "Keep the intro under 1000 characters." };

  const cleaned = sanitizeFields(input.fields);
  if ("error" in cleaned) return { ok: false, error: cleaned.error };

  const m = await manageable(input.eventSlug);
  if (!m.ok) return { ok: false, error: m.error };
  const { supabase, event } = m;

  // Unique slug per event: title-based, with a numeric suffix on collision.
  const base = slugifyTitle(title) || input.kind;
  const { data: existing } = await supabase
    .from("application_forms")
    .select("slug, sort_order")
    .eq("event_id", event.id);
  const taken = new Set((existing ?? []).map((f) => f.slug));
  let slug = RESERVED_FORM_SLUGS.has(base) ? `${base}-form` : base;
  for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
  const sortOrder = Math.max(-1, ...(existing ?? []).map((f) => f.sort_order)) + 1;

  const { error } = await supabase.from("application_forms").insert({
    event_id: event.id,
    kind: input.kind,
    slug,
    title,
    intro: intro || null,
    is_open: true,
    fields: cleaned.fields,
    sort_order: sortOrder,
  });
  if (error) return { ok: false, error: "The form could not be created." };

  await syncEventFlags(supabase, event.id);
  refresh(event.slug);
  return { ok: true, path: formPath(event.slug, { kind: input.kind, slug }) };
}

export async function setApplicationFormOpen(input: {
  eventSlug: string;
  formId: string;
  open: boolean;
}): Promise<Result> {
  const m = await manageable(input.eventSlug);
  if (!m.ok) return { ok: false, error: m.error };
  const { supabase, event } = m;

  const { data, error } = await supabase
    .from("application_forms")
    .update({ is_open: input.open })
    .eq("id", input.formId)
    .eq("event_id", event.id)
    .select("id");
  if (error || !data || data.length === 0) return { ok: false, error: "The form could not be updated." };

  await syncEventFlags(supabase, event.id);
  refresh(event.slug);
  return { ok: true };
}

/**
 * Removes a form. Applications already submitted through it are kept (their
 * form link is cleared), so no delegate's record or allotment is lost.
 */
export async function deleteApplicationForm(input: {
  eventSlug: string;
  formId: string;
}): Promise<Result> {
  const m = await manageable(input.eventSlug);
  if (!m.ok) return { ok: false, error: m.error };
  const { supabase, event } = m;

  const { data, error } = await supabase
    .from("application_forms")
    .delete()
    .eq("id", input.formId)
    .eq("event_id", event.id)
    .select("id");
  if (error || !data || data.length === 0) return { ok: false, error: "The form could not be deleted." };

  await syncEventFlags(supabase, event.id);
  refresh(event.slug);
  return { ok: true };
}
