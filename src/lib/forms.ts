import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type {
  ApplicationForm,
  ApplicationFormKind,
  FormAnswer,
  FormField,
  FormFieldType,
} from "@/types/database";

export const FORM_FIELD_TYPES: FormFieldType[] = ["text", "textarea", "select"];
export const MAX_FORM_FIELDS = 12;
/** Slugs that would collide with static routes under /events/[slug]. */
export const RESERVED_FORM_SLUGS = new Set(["apply", "committees"]);

/** Legacy URL each kind's first form is served at. */
export const LEGACY_FORM_SLUG: Record<ApplicationFormKind, string> = {
  delegate: "register",
  eb: "eb-apply",
};

export function formPath(eventSlug: string, form: Pick<ApplicationForm, "kind" | "slug">): string {
  return form.slug === LEGACY_FORM_SLUG[form.kind]
    ? `/events/${eventSlug}/${form.slug}`
    : `/events/${eventSlug}/apply/${form.slug}`;
}

export function slugifyTitle(title: string): string {
  return title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

/**
 * Cleans untrusted field definitions from the admin UI: trims labels, drops
 * blanks, de-duplicates select options and gives every field a stable id.
 * Returns an error string when something is unusable.
 */
export function sanitizeFields(raw: unknown): { fields: FormField[] } | { error: string } {
  if (!Array.isArray(raw)) return { fields: [] };
  if (raw.length > MAX_FORM_FIELDS) return { error: `A form can have at most ${MAX_FORM_FIELDS} extra questions.` };

  const fields: FormField[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const r = item as Record<string, unknown>;
    const label = typeof r.label === "string" ? r.label.trim() : "";
    if (!label) return { error: "Every extra question needs a label." };
    if (label.length > 200) return { error: "Question labels must be under 200 characters." };

    const type = FORM_FIELD_TYPES.find((t) => t === r.type) ?? "text";
    let id = typeof r.id === "string" && /^[a-z0-9_-]{1,40}$/i.test(r.id) ? r.id : "";
    if (!id || seen.has(id)) id = `q${fields.length + 1}-${Math.random().toString(36).slice(2, 7)}`;
    seen.add(id);

    const field: FormField = { id, label, type, required: r.required === true };
    if (type === "select") {
      const options = Array.isArray(r.options)
        ? [...new Set(r.options.filter((o): o is string => typeof o === "string").map((o) => o.trim()).filter(Boolean))]
        : [];
      if (options.length < 2) return { error: `"${label}" needs at least two choices.` };
      if (options.some((o) => o.length > 120)) return { error: "Choices must be under 120 characters." };
      field.options = options.slice(0, 30);
    }
    fields.push(field);
  }
  return { fields };
}

/** Reads and validates a form's extra answers from submitted FormData. */
export function collectAnswers(
  fd: FormData,
  fields: FormField[],
): { answers: FormAnswer[]; errors: Record<string, string> } {
  const answers: FormAnswer[] = [];
  const errors: Record<string, string> = {};
  for (const f of fields) {
    const raw = fd.get(`extra_${f.id}`);
    const value = typeof raw === "string" ? raw.trim() : "";
    const key = `extra_${f.id}`;
    if (!value) {
      if (f.required) errors[key] = "This question is required.";
      continue;
    }
    if (f.type === "select" && !(f.options ?? []).includes(value)) {
      errors[key] = "Choose one of the listed options.";
      continue;
    }
    if (value.length > (f.type === "textarea" ? 3000 : 500)) {
      errors[key] = "That answer is too long.";
      continue;
    }
    answers.push({ label: f.label, value });
  }
  return { answers, errors };
}

/** All forms for an event, oldest first. Public read (RLS hides drafts). */
export const getEventForms = cache(async (eventId: string): Promise<ApplicationForm[]> => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("application_forms")
    .select("*")
    .eq("event_id", eventId)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });
  return (data ?? []) as ApplicationForm[];
});
