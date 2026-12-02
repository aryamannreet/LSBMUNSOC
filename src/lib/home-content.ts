/**
 * Editable copy for the Main Hub home page. Stored as one public row in
 * `society_settings` (key = HOME_SETTING_KEY) and edited from Studio >
 * Global Society > Home page. Every field falls back to DEFAULT_HOME so a
 * missing or partly filled row never breaks the page.
 */

export const HOME_SETTING_KEY = "home_page";

export interface HomeContent {
  hero: {
    eyebrow: string;
    line1: string;
    line2: string;
    line3: string;
    body: string;
    primary_label: string;
    primary_href: string;
    secondary_label: string;
    secondary_href: string;
  };
  flagship: {
    empty_text: string;
    cta_label: string;
  };
  secretariat: {
    eyebrow: string;
    heading: string;
    button_label: string;
    /** How many society-wide executive members to show (1-12). */
    limit: number;
  };
  campus: {
    eyebrow: string;
    heading: string;
    address: string;
    transit_label: string;
    transit_value: string;
    maps_url: string;
    maps_button_label: string;
    map_embed_url: string;
  };
}

export const DEFAULT_HOME: HomeContent = {
  hero: {
    eyebrow: "Legacy School Bangalore // Bengaluru",
    line1: "Model UN.",
    line2: "Moot Court.",
    line3: "Intra-MUN.",
    body: "The Legacy MUN Society trains students to research, argue and negotiate. We host conferences, send delegations, and publish the resources we wish we had on day one.",
    primary_label: "Explore Conferences",
    primary_href: "/conferences",
    secondary_label: "Delegate Resources",
    secondary_href: "/resources",
  },
  flagship: {
    empty_text:
      "Our next flagship conference will be announced soon. Browse the directory for past and upcoming events.",
    cta_label: "Open the microsite",
  },
  secretariat: {
    eyebrow: "Executive Board // 2026–27",
    heading: "The Secretariat",
    button_label: "Full Roster",
    limit: 4,
  },
  campus: {
    eyebrow: "Campus & Venue",
    heading: "Legacy School Bangalore",
    address: "6/1A, 6/2, Byrathi, Hennur–Bagalur Main Road, Bengaluru, Karnataka 560077, India",
    transit_label: "Transit Access",
    transit_value: "25 min from BLR Airport",
    maps_url: "https://maps.google.com/?q=Legacy+School+Bangalore+Byrathi",
    maps_button_label: "Open in Google Maps",
    map_embed_url:
      "https://www.openstreetmap.org/export/embed.html?bbox=77.6360%2C13.0540%2C77.6610%2C13.0730&layer=mapnik&marker=13.0637%2C77.6486",
  },
};

const str = (v: unknown, fallback: string) =>
  typeof v === "string" && v.trim() ? v.trim() : fallback;

/** Only same-site paths or https URLs; blocks javascript: and friends. */
export const safeHref = (v: unknown, fallback: string) => {
  const s = str(v, fallback);
  return s.startsWith("/") || s.startsWith("https://") ? s : fallback;
};

const obj = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};

/** Merge a stored JSON value over the defaults, field by field. */
export function parseHomeContent(raw: unknown): HomeContent {
  const root = obj(raw);
  const h = obj(root.hero);
  const f = obj(root.flagship);
  const s = obj(root.secretariat);
  const c = obj(root.campus);
  const d = DEFAULT_HOME;

  const limit = Number(s.limit);

  return {
    hero: {
      eyebrow: str(h.eyebrow, d.hero.eyebrow),
      line1: str(h.line1, d.hero.line1),
      line2: str(h.line2, d.hero.line2),
      line3: str(h.line3, d.hero.line3),
      body: str(h.body, d.hero.body),
      primary_label: str(h.primary_label, d.hero.primary_label),
      primary_href: safeHref(h.primary_href, d.hero.primary_href),
      secondary_label: str(h.secondary_label, d.hero.secondary_label),
      secondary_href: safeHref(h.secondary_href, d.hero.secondary_href),
    },
    flagship: {
      empty_text: str(f.empty_text, d.flagship.empty_text),
      cta_label: str(f.cta_label, d.flagship.cta_label),
    },
    secretariat: {
      eyebrow: str(s.eyebrow, d.secretariat.eyebrow),
      heading: str(s.heading, d.secretariat.heading),
      button_label: str(s.button_label, d.secretariat.button_label),
      limit: Number.isFinite(limit) ? Math.min(12, Math.max(1, Math.round(limit))) : d.secretariat.limit,
    },
    campus: {
      eyebrow: str(c.eyebrow, d.campus.eyebrow),
      heading: str(c.heading, d.campus.heading),
      address: str(c.address, d.campus.address),
      transit_label: str(c.transit_label, d.campus.transit_label),
      transit_value: str(c.transit_value, d.campus.transit_value),
      maps_url: safeHref(c.maps_url, d.campus.maps_url),
      maps_button_label: str(c.maps_button_label, d.campus.maps_button_label),
      map_embed_url: safeHref(c.map_embed_url, d.campus.map_embed_url),
    },
  };
}
