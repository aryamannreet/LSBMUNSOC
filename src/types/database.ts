/**
 * Database types for the Legacy MUN Society platform.
 * Keep in sync with supabase/migrations/001_schema.sql.
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

/* ------------------------------------------------------------------ */
/* Shared unions                                                       */
/* ------------------------------------------------------------------ */

export type AppRole =
  | "super_admin"
  | "event_editor"
  | "chair"
  | "crisis_director"
  | "ipc_press";

export type EventType = "mun" | "moot_court" | "intra_mun";
export type EventStatus = "draft" | "published" | "live" | "archived";

export type CommitteeKind = "general" | "crisis" | "press" | "bench";
export type CommitteeLiveStatus = "upcoming" | "in_session" | "recess" | "closed";

export type ApplicationStatus =
  | "pending"
  | "shortlisted"
  | "accepted"
  | "waitlisted"
  | "rejected"
  /** Delegates only: a portfolio has been confirmed via confirm_allotment. */
  | "allotted";

export type EbPosition =
  | "chair"
  | "vice_chair"
  | "rapporteur"
  | "crisis_director"
  | "judge"
  | "press";

export type ChairingSessionStatus =
  | "scheduled"
  | "in_progress"
  | "suspended"
  | "closed";

export type SpeechKind =
  | "gsl"
  | "moderated_caucus"
  | "poi"
  | "right_of_reply"
  | "other";

export type CrisisSeverity = "info" | "breaking" | "critical";
export type CrisisKind = "public_briefing" | "breaking_intel" | "directive_outcome";

export type IpcRole = "journalist" | "photographer" | "editor";
export type IpcStatus = "assigned" | "active" | "released";

export type PressArticleStatus = "draft" | "review" | "published";
export type PressArticleKind = "article" | "caricature";

export type ResourceCategory =
  | "background_guide"
  | "rules_of_procedure"
  | "handbook"
  | "form"
  | "moot_memorial_guide"
  | "position_paper"
  | "other";

export type SecretariatTier = "executive" | "head";

export type InquiryStatus = "new" | "read" | "replied" | "archived";

export type EventPageKind = "event_home" | "committee" | "custom";

/* ------------------------------------------------------------------ */
/* Theme tokens                                                        */
/* ------------------------------------------------------------------ */

export interface ThemeTokens {
  /** Display headers, active nav, primary buttons. */
  primary_color: string;
  /** Surgical accent only: 2px rules, live dots, link-hover underlines. */
  accent_color: string;
  bg_color: string;
  text_color: string;
  border_style: "hairline" | "solid" | "none";
}

/* ------------------------------------------------------------------ */
/* Page blocks                                                         */
/* ------------------------------------------------------------------ */

/** Per-block presentation controls. Stored alongside `props` in the JSONB. */
export type BlockLayout =
  | "1-col"
  | "2-col-split"
  | "3-col-grid"
  | "asymmetric-broadsheet";
export type BlockSpacing = "compact" | "normal" | "spacious";
export type BlockBackground = "canvas" | "card" | "tint";

export interface BlockStyle {
  /** Each block supplies its own default when omitted. */
  layout?: BlockLayout;
  /** Defaults to "normal". */
  spacing?: BlockSpacing;
  /** Defaults to "canvas". */
  background?: BlockBackground;
}

export type HeroVariant =
  | "asymmetric-broadsheet"
  | "centered-editorial"
  | "full-bleed-banner"
  | "minimal-dossier";

export interface HeroBlockProps {
  /** Defaults to "asymmetric-broadsheet". */
  variant?: HeroVariant;
  eyebrow?: string;
  heading: string;
  subheading?: string;
  cta_label?: string;
  cta_href?: string;
  background_image_url?: string;
  show_live_indicator?: boolean;
  meta?: { label: string; value: string }[];
}

export interface EditorialLetterOrBriefProps {
  variant: "letter" | "brief";
  heading: string;
  /** Markdown. Render through a sanitizing pipeline. */
  body_markdown: string;
  author_name?: string;
  author_title?: string;
  signature_url?: string;
}

export interface CommitteesOrBenchesDirectoryProps {
  heading: string;
  source: "committees" | "benches";
  /** Restrict to these committee slugs; omit for all in the event. */
  committee_slugs?: string[];
  layout: "grid" | "list";
  show_agenda?: boolean;
}

export interface EbOrJudgesGridProps {
  heading: string;
  /** Null/omitted = event-wide board. */
  committee_id?: string | null;
  members: {
    name: string;
    role: string;
    bio?: string;
    photo_url?: string;
  }[];
}

export interface PortfolioOrCountryMatrixProps {
  heading: string;
  committee_id: string | null;
  show_allocation_status: boolean;
  columns?: 2 | 3 | 4 | 5 | 6;
}

export interface TimelineOrScheduleProps {
  heading: string;
  items: {
    /** ISO timestamp or a free-form label such as "Day 1, 09:00". */
    time: string;
    title: string;
    description?: string;
    location?: string;
  }[];
}

export interface DocumentsAndGuidesProps {
  heading: string;
  /** Explicit resources; otherwise filter by category within the event. */
  resource_ids?: string[];
  category?: ResourceCategory;
}

export interface FaqAccordionProps {
  heading: string;
  items: { question: string; answer: string }[];
}

export interface GalleryGridProps {
  heading: string;
  images: { url: string; alt: string; caption?: string }[];
  columns?: 2 | 3 | 4;
}

export interface CustomHtmlCssBlockProps {
  /** Must be sanitized (sanitize-html) before render. */
  html: string;
  css?: string;
}

interface BlockBase<T extends string, P> {
  id: string;
  type: T;
  props: P;
  style?: BlockStyle;
  /** Defaults to true when omitted. */
  visible?: boolean;
}

export type HeroBlock = BlockBase<"hero_block", HeroBlockProps>;
export type EditorialLetterOrBriefBlock = BlockBase<
  "editorial_letter_or_brief",
  EditorialLetterOrBriefProps
>;
export type CommitteesOrBenchesDirectoryBlock = BlockBase<
  "committees_or_benches_directory",
  CommitteesOrBenchesDirectoryProps
>;
export type EbOrJudgesGridBlock = BlockBase<
  "eb_or_judges_grid",
  EbOrJudgesGridProps
>;
export type PortfolioOrCountryMatrixBlock = BlockBase<
  "portfolio_or_country_matrix",
  PortfolioOrCountryMatrixProps
>;
export type TimelineOrScheduleBlock = BlockBase<
  "timeline_or_schedule",
  TimelineOrScheduleProps
>;
export type DocumentsAndGuidesBlock = BlockBase<
  "documents_and_guides",
  DocumentsAndGuidesProps
>;
export type FaqAccordionBlock = BlockBase<"faq_accordion", FaqAccordionProps>;
export type GalleryGridBlock = BlockBase<"gallery_grid", GalleryGridProps>;
export type CustomHtmlCssBlock = BlockBase<
  "custom_html_css_block",
  CustomHtmlCssBlockProps
>;

export type BlockConfig =
  | HeroBlock
  | EditorialLetterOrBriefBlock
  | CommitteesOrBenchesDirectoryBlock
  | EbOrJudgesGridBlock
  | PortfolioOrCountryMatrixBlock
  | TimelineOrScheduleBlock
  | DocumentsAndGuidesBlock
  | FaqAccordionBlock
  | GalleryGridBlock
  | CustomHtmlCssBlock;

export type BlockType = BlockConfig["type"];

/* ------------------------------------------------------------------ */
/* Row interfaces (timestamps are ISO strings, dates are YYYY-MM-DD)   */
/* ------------------------------------------------------------------ */

export interface UserRole {
  id: string;
  user_id: string;
  role: AppRole;
  /** Null = role applies to all events. */
  event_id: string | null;
  created_at: string;
}

export interface Event {
  id: string;
  slug: string;
  name: string;
  type: EventType;
  status: EventStatus;
  tagline: string | null;
  description: string | null;
  start_date: string | null;
  end_date: string | null;
  venue: string | null;
  cover_image_url: string | null;
  theme: ThemeTokens;
  registration_open: boolean;
  /** Enables /events/[slug]/register (delegate applications). */
  enable_native_reg: boolean;
  /** Enables /events/[slug]/eb-apply (executive board applications). */
  enable_eb_apps: boolean;
  /** Externally hosted delegation trip: links out instead of a microsite. */
  is_external: boolean;
  external_url: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface EventPage {
  id: string;
  event_id: string;
  /** Unique within the event. `home` is the microsite landing page. */
  slug: string;
  title: string;
  kind: EventPageKind;
  /** Set when kind = 'committee'. */
  committee_id: string | null;
  /** Merged over the event theme at render time. */
  theme_override: Partial<ThemeTokens> | null;
  blocks: BlockConfig[];
  is_published: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export type AttendanceStatus = "present" | "present_voting" | "absent";

export interface PortfolioAllocation {
  name: string;
  /** Live roll-call state, written by the chair console. Omitted = not yet called. */
  attendance?: AttendanceStatus;
  /** Delegate display name once allocated. */
  allocated_to?: string | null;
  status: "open" | "allocated" | "confirmed";
  /** delegate_applications.id of the allottee (set by confirm_allotment). */
  allocated_application_id?: string | null;
}

export interface CommitteePortfolio {
  id: string;
  event_id: string;
  slug: string;
  name: string;
  abbreviation: string | null;
  kind: CommitteeKind;
  agenda: string | null;
  description: string | null;
  capacity: number | null;
  /** Country / character / counsel allocations. */
  portfolios: PortfolioAllocation[];
  live_status: CommitteeLiveStatus;
  chair_user_id: string | null;
  crisis_director_user_id: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export type FormFieldType = "text" | "textarea" | "select";

/** An extra question an admin adds to an application form. */
export interface FormField {
  id: string;
  label: string;
  type: FormFieldType;
  required: boolean;
  /** Choices for `select` fields. */
  options?: string[];
}

/** A stored answer; the label is copied so later edits to the form do not lose context. */
export interface FormAnswer {
  label: string;
  value: string;
}

export type ApplicationFormKind = "delegate" | "eb";

export interface ApplicationForm {
  id: string;
  event_id: string;
  kind: ApplicationFormKind;
  slug: string;
  title: string;
  intro: string | null;
  is_open: boolean;
  fields: FormField[];
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface DelegateApplication {
  id: string;
  event_id: string;
  /** 1st choice at submission; moves to the allotted committee on allotment. */
  committee_id: string | null;
  /** Ordered committee ids: 1st, 2nd, 3rd preference. */
  committee_preferences: string[];
  full_name: string;
  email: string;
  phone: string | null;
  grade: string | null;
  school: string | null;
  portfolio_preferences: string[];
  experience: string | null;
  /** application_forms.id this came in through; null for hand-added or deleted-form rows. */
  form_id: string | null;
  /** Answers to the form's extra questions. */
  answers: FormAnswer[];
  status: ApplicationStatus;
  allocated_portfolio: string | null;
  internal_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface EbApplication {
  id: string;
  event_id: string;
  full_name: string;
  email: string;
  grade: string | null;
  position: EbPosition;
  committee_preference: string | null;
  experience: string | null;
  motivation: string | null;
  form_id: string | null;
  answers: FormAnswer[];
  status: ApplicationStatus;
  internal_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface ChairingSession {
  id: string;
  committee_id: string;
  session_number: number;
  title: string;
  status: ChairingSessionStatus;
  current_motion: string | null;
  speaking_time_seconds: number;
  speakers_list: string[];
  chair_user_id: string | null;
  started_at: string | null;
  ended_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface SpeechLog {
  id: string;
  session_id: string;
  speaker_name: string;
  portfolio: string | null;
  kind: SpeechKind;
  duration_seconds: number | null;
  notes: string | null;
  /** Chair's private score, 0-10. */
  score: number | null;
  created_at: string;
}

export interface CrisisUpdate {
  id: string;
  committee_id: string;
  title: string;
  body: string;
  severity: CrisisSeverity;
  kind: CrisisKind;
  is_public: boolean;
  author_user_id: string | null;
  published_at: string;
  created_at: string;
}

export interface IpcAssignment {
  id: string;
  event_id: string;
  committee_id: string | null;
  journalist_name: string;
  journalist_email: string | null;
  agency: string | null;
  role: IpcRole;
  user_id: string | null;
  status: IpcStatus;
  created_at: string;
}

export interface PressArticle {
  id: string;
  event_id: string;
  committee_id: string | null;
  assignment_id: string | null;
  slug: string;
  title: string;
  excerpt: string | null;
  body: string;
  author_name: string;
  cover_image_url: string | null;
  kind: PressArticleKind;
  status: PressArticleStatus;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Secretariat {
  id: string;
  /** Null = society-wide secretariat. */
  event_id: string | null;
  name: string;
  title: string;
  bio: string | null;
  grade: string | null;
  photo_url: string | null;
  tier: SecretariatTier;
  socials: Record<string, string>;
  sort_order: number;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export interface Resource {
  id: string;
  /** Null = society-wide resource. */
  event_id: string | null;
  committee_id: string | null;
  title: string;
  description: string | null;
  category: ResourceCategory;
  /** Monospace document code, e.g. "ROP-01". */
  doc_code: string | null;
  file_url: string;
  sort_order: number;
  is_public: boolean;
  created_at: string;
  updated_at: string;
}

export interface SocietySetting {
  id: string;
  key: string;
  value: Json;
  description: string | null;
  is_public: boolean;
  updated_at: string;
}

export interface Inquiry {
  id: string;
  event_id: string | null;
  name: string;
  email: string;
  subject: string | null;
  message: string;
  status: InquiryStatus;
  created_at: string;
}

/** Return value of the `confirm_allotment` Postgres function. */
export interface ConfirmAllotmentResult {
  full_name: string;
  email: string;
  committee_id: string;
  committee_name: string;
  committee_slug: string;
  portfolio_name: string;
}

/* ------------------------------------------------------------------ */
/* Supabase `Database` generic                                         */
/* ------------------------------------------------------------------ */

/**
 * supabase-js requires rows to be assignable to Record<string, unknown>, which
 * interfaces are not. Mapping them yields an equivalent anonymous object type.
 */
type Plain<T> = { [K in keyof T]: T[K] };
type Insertable<Row, Required extends keyof Row> = Plain<
  Pick<Row, Required> & Partial<Omit<Row, Required>>
>;

type TableDef<Row, Required extends keyof Row> = {
  Row: Plain<Row>;
  Insert: Insertable<Row, Required>;
  Update: Partial<Plain<Row>>;
  Relationships: [];
};

export interface Database {
  public: {
    Tables: {
      user_roles: TableDef<UserRole, "user_id" | "role">;
      events: TableDef<Event, "slug" | "name" | "type">;
      event_pages: TableDef<EventPage, "event_id" | "slug" | "title">;
      committee_portfolios: TableDef<
        CommitteePortfolio,
        "event_id" | "slug" | "name"
      >;
      delegate_applications: TableDef<
        DelegateApplication,
        "event_id" | "full_name" | "email"
      >;
      eb_applications: TableDef<
        EbApplication,
        "event_id" | "full_name" | "email" | "position"
      >;
      application_forms: TableDef<
        ApplicationForm,
        "event_id" | "kind" | "slug" | "title"
      >;
      chairing_sessions: TableDef<
        ChairingSession,
        "committee_id" | "session_number" | "title"
      >;
      speech_logs: TableDef<SpeechLog, "session_id" | "speaker_name">;
      crisis_updates: TableDef<CrisisUpdate, "committee_id" | "title" | "body">;
      ipc_assignments: TableDef<
        IpcAssignment,
        "event_id" | "journalist_name" | "role"
      >;
      press_articles: TableDef<
        PressArticle,
        "event_id" | "slug" | "title" | "body" | "author_name"
      >;
      secretariat: TableDef<Secretariat, "name" | "title">;
      resources: TableDef<Resource, "title" | "file_url">;
      society_settings: TableDef<SocietySetting, "key" | "value">;
      inquiries: TableDef<Inquiry, "name" | "email" | "message">;
    };
    Views: { [_ in never]: never };
    Functions: {
      confirm_allotment: {
        Args: {
          p_event_id: string;
          p_application_id: string;
          p_committee_id: string;
          p_portfolio_name: string;
        };
        Returns: ConfirmAllotmentResult;
      };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
}

export type TableName = keyof Database["public"]["Tables"];
export type Row<T extends TableName> = Database["public"]["Tables"][T]["Row"];
export type InsertRow<T extends TableName> =
  Database["public"]["Tables"][T]["Insert"];
export type UpdateRow<T extends TableName> =
  Database["public"]["Tables"][T]["Update"];
