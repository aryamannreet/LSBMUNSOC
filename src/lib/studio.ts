import type {
  BlockConfig,
  BlockType,
  Event,
  EventPage,
  Resource,
  Secretariat,
  SocietySetting,
  ThemeTokens,
} from "@/types/database";

/* ------------------------------------------------------------------ */
/* Data shipped from the server page to the workspace                  */
/* ------------------------------------------------------------------ */

export type StudioEvent = Pick<Event, "id" | "slug" | "name" | "status" | "theme" | "is_external">;

export interface StudioCommittee {
  id: string;
  event_id: string;
  slug: string;
  name: string;
  kind: string;
}

export interface StudioData {
  isSuperAdmin: boolean;
  events: StudioEvent[];
  pages: EventPage[];
  committees: StudioCommittee[];
  settings: SocietySetting[];
  secretariat: Secretariat[];
  resources: Resource[];
}

export type ActionResult<T extends object = object> =
  | ({ ok: true } & T)
  | { ok: false; error: string };

/* ------------------------------------------------------------------ */
/* Block field schema (drives the inspector forms)                     */
/* ------------------------------------------------------------------ */

export type FieldDef =
  | {
      key: string;
      label: string;
      kind: "text" | "textarea" | "url" | "code" | "bool" | "committee" | "csv";
      hint?: string;
    }
  | { key: string; label: string; kind: "media"; accept: "image" | "any" }
  | { key: string; label: string; kind: "number" | "select"; options: { value: string; label: string }[] }
  | { key: string; label: string; kind: "list"; itemLabel: string; fields: FieldDef[] };

export interface BlockDef {
  type: BlockType;
  label: string;
  fields: FieldDef[];
  defaults: () => Record<string, unknown>;
}

const opts = (...values: string[]) => values.map((v) => ({ value: v, label: v }));

export const BLOCK_DEFS: BlockDef[] = [
  {
    type: "hero_block",
    label: "Hero",
    fields: [
      {
        key: "variant",
        label: "Variant",
        kind: "select",
        options: opts("asymmetric-broadsheet", "centered-editorial", "full-bleed-banner", "minimal-dossier"),
      },
      { key: "eyebrow", label: "Eyebrow", kind: "text" },
      { key: "heading", label: "Heading", kind: "text" },
      { key: "subheading", label: "Subheading", kind: "textarea" },
      { key: "cta_label", label: "Button label", kind: "text" },
      { key: "cta_href", label: "Button link", kind: "url" },
      { key: "background_image_url", label: "Background image", kind: "media", accept: "image" },
      { key: "show_live_indicator", label: "Show live indicator", kind: "bool" },
      {
        key: "meta",
        label: "Meta rows",
        kind: "list",
        itemLabel: "Row",
        fields: [
          { key: "label", label: "Label", kind: "text" },
          { key: "value", label: "Value", kind: "text" },
        ],
      },
    ],
    defaults: () => ({ variant: "asymmetric-broadsheet", heading: "New heading" }),
  },
  {
    type: "editorial_letter_or_brief",
    label: "Letter / brief",
    fields: [
      { key: "variant", label: "Variant", kind: "select", options: opts("letter", "brief") },
      { key: "heading", label: "Heading", kind: "text" },
      { key: "body_markdown", label: "Body (Markdown)", kind: "textarea" },
      { key: "author_name", label: "Author name", kind: "text" },
      { key: "author_title", label: "Author title", kind: "text" },
      { key: "signature_url", label: "Signature image", kind: "media", accept: "image" },
    ],
    defaults: () => ({ variant: "letter", heading: "A note from the Secretariat", body_markdown: "Write here." }),
  },
  {
    type: "committees_or_benches_directory",
    label: "Committees directory",
    fields: [
      { key: "heading", label: "Heading", kind: "text" },
      { key: "source", label: "Source", kind: "select", options: opts("committees", "benches") },
      { key: "layout", label: "Layout", kind: "select", options: opts("grid", "list") },
      { key: "show_agenda", label: "Show agenda", kind: "bool" },
      {
        key: "committee_slugs",
        label: "Only these slugs",
        kind: "csv",
        hint: "Comma separated. Leave empty for all.",
      },
    ],
    defaults: () => ({ heading: "Committees", source: "committees", layout: "grid", show_agenda: true }),
  },
  {
    type: "eb_or_judges_grid",
    label: "Board / judges grid",
    fields: [
      { key: "heading", label: "Heading", kind: "text" },
      { key: "committee_id", label: "Committee", kind: "committee" },
      {
        key: "members",
        label: "Members",
        kind: "list",
        itemLabel: "Member",
        fields: [
          { key: "name", label: "Name", kind: "text" },
          { key: "role", label: "Role", kind: "text" },
          { key: "bio", label: "Bio", kind: "textarea" },
          { key: "photo_url", label: "Photo", kind: "media", accept: "image" },
        ],
      },
    ],
    defaults: () => ({ heading: "Executive Board", committee_id: null, members: [] }),
  },
  {
    type: "portfolio_or_country_matrix",
    label: "Portfolio matrix",
    fields: [
      { key: "heading", label: "Heading", kind: "text" },
      { key: "committee_id", label: "Committee", kind: "committee" },
      { key: "show_allocation_status", label: "Show allocation status", kind: "bool" },
      {
        key: "columns",
        label: "Columns",
        kind: "number",
        options: ["2", "3", "4", "5", "6"].map((v) => ({ value: v, label: v })),
      },
    ],
    defaults: () => ({ heading: "Portfolios", committee_id: null, show_allocation_status: true }),
  },
  {
    type: "timeline_or_schedule",
    label: "Timeline / schedule",
    fields: [
      { key: "heading", label: "Heading", kind: "text" },
      {
        key: "items",
        label: "Items",
        kind: "list",
        itemLabel: "Item",
        fields: [
          { key: "time", label: "Time", kind: "text" },
          { key: "title", label: "Title", kind: "text" },
          { key: "description", label: "Description", kind: "textarea" },
          { key: "location", label: "Location", kind: "text" },
        ],
      },
    ],
    defaults: () => ({ heading: "Schedule", items: [{ time: "Day 1, 09:00", title: "Opening ceremony" }] }),
  },
  {
    type: "documents_and_guides",
    label: "Documents & guides",
    fields: [
      { key: "heading", label: "Heading", kind: "text" },
      {
        key: "category",
        label: "Category",
        kind: "select",
        options: [
          { value: "", label: "All" },
          { value: "background_guide", label: "Background guide" },
          { value: "rules_of_procedure", label: "Rules of procedure" },
          { value: "handbook", label: "Handbook" },
          { value: "form", label: "Form" },
          { value: "moot_memorial_guide", label: "Moot memorial guide" },
          { value: "position_paper", label: "Position paper" },
          { value: "other", label: "Other" },
        ],
      },
    ],
    defaults: () => ({ heading: "Documents" }),
  },
  {
    type: "faq_accordion",
    label: "FAQ accordion",
    fields: [
      { key: "heading", label: "Heading", kind: "text" },
      {
        key: "items",
        label: "Questions",
        kind: "list",
        itemLabel: "Question",
        fields: [
          { key: "question", label: "Question", kind: "text" },
          { key: "answer", label: "Answer", kind: "textarea" },
        ],
      },
    ],
    defaults: () => ({ heading: "Frequently asked questions", items: [{ question: "Question?", answer: "Answer." }] }),
  },
  {
    type: "gallery_grid",
    label: "Gallery",
    fields: [
      { key: "heading", label: "Heading", kind: "text" },
      {
        key: "columns",
        label: "Columns",
        kind: "number",
        options: ["2", "3", "4"].map((v) => ({ value: v, label: v })),
      },
      {
        key: "images",
        label: "Images",
        kind: "list",
        itemLabel: "Image",
        fields: [
          { key: "url", label: "Image", kind: "media", accept: "image" },
          { key: "alt", label: "Alt text", kind: "text" },
          { key: "caption", label: "Caption", kind: "text" },
        ],
      },
    ],
    defaults: () => ({ heading: "Gallery", columns: 3, images: [] }),
  },
  {
    type: "custom_html_css_block",
    label: "Custom HTML / CSS",
    fields: [
      {
        key: "html",
        label: "HTML",
        kind: "code",
        hint: "Sanitized on the server: scripts, forms, iframes and inline styles are removed.",
      },
      {
        key: "css",
        label: "CSS",
        kind: "code",
        hint: "Scoped to this block: write plain rules and optional @media. url(), @import, @font-face, @keyframes and nested rules are stripped.",
      },
    ],
    defaults: () => ({ html: "<p>Custom content</p>", css: "" }),
  },
];

export const BLOCK_DEF_BY_TYPE = Object.fromEntries(BLOCK_DEFS.map((d) => [d.type, d])) as Record<
  BlockType,
  BlockDef
>;

const BLOCK_TYPES = new Set<string>(BLOCK_DEFS.map((d) => d.type));

export function newBlock(type: BlockType): BlockConfig {
  return {
    id: crypto.randomUUID(),
    type,
    props: BLOCK_DEF_BY_TYPE[type].defaults(),
    visible: true,
  } as unknown as BlockConfig;
}

/* ------------------------------------------------------------------ */
/* Validation (used by the server actions; safe on the client too)     */
/* ------------------------------------------------------------------ */

export const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** Static sibling routes under /events/[slug] that a custom page must not shadow. */
export const RESERVED_PAGE_SLUGS = new Set(["home", "committees", "register", "eb-apply", "apply"]);

const BORDER_STYLES = new Set(["hairline", "solid", "none"]);

/** Keeps only valid hex colors and a known border style; empty result is null. */
export function sanitizeThemeOverride(raw: unknown): Partial<ThemeTokens> | null {
  if (!raw || typeof raw !== "object") return null;
  const src = raw as Record<string, unknown>;
  const out: Partial<ThemeTokens> = {};
  for (const key of ["primary_color", "accent_color", "bg_color", "text_color"] as const) {
    const v = src[key];
    if (typeof v === "string" && HEX_COLOR.test(v)) out[key] = v;
  }
  if (typeof src.border_style === "string" && BORDER_STYLES.has(src.border_style)) {
    out.border_style = src.border_style as ThemeTokens["border_style"];
  }
  return Object.keys(out).length > 0 ? out : null;
}

const LAYOUTS = new Set(["1-col", "2-col-split", "3-col-grid", "asymmetric-broadsheet"]);
const SPACINGS = new Set(["compact", "normal", "spacious"]);
const BACKGROUNDS = new Set(["canvas", "card", "tint"]);

/**
 * Drops unknown block types and unknown keys. Props are stored as supplied:
 * Custom HTML/CSS is sanitized at render time by CustomHtmlBlock.
 */
export function sanitizeBlocks(raw: unknown): BlockConfig[] | null {
  if (!Array.isArray(raw) || raw.length > 100) return null;
  const out: BlockConfig[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (!item || typeof item !== "object") return null;
    const b = item as Record<string, unknown>;
    if (typeof b.id !== "string" || b.id.length === 0 || b.id.length > 64 || seen.has(b.id)) return null;
    if (typeof b.type !== "string" || !BLOCK_TYPES.has(b.type)) return null;
    if (!b.props || typeof b.props !== "object" || Array.isArray(b.props)) return null;
    seen.add(b.id);

    const style: Record<string, string> = {};
    const s = (b.style ?? {}) as Record<string, unknown>;
    if (typeof s.layout === "string" && LAYOUTS.has(s.layout)) style.layout = s.layout;
    if (typeof s.spacing === "string" && SPACINGS.has(s.spacing)) style.spacing = s.spacing;
    if (typeof s.background === "string" && BACKGROUNDS.has(s.background)) style.background = s.background;

    const block: Record<string, unknown> = { id: b.id, type: b.type, props: b.props };
    if (Object.keys(style).length > 0) block.style = style;
    if (b.visible === false) block.visible = false;
    out.push(block as unknown as BlockConfig);
  }
  return out;
}
