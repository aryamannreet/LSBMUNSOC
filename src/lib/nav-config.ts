/**
 * Editable main-menu settings. Stored as one public row in `society_settings`
 * (key = NAV_SETTING_KEY) and edited from Studio > Global Society > Menu.
 * Falls back to DEFAULT_NAV for anything missing, so the row is optional.
 *
 * The four menu columns are fixed (they carry their own icons); the editor can
 * rename, relink, hide and reorder them, and override their sublinks. A column
 * with no custom sublinks keeps its automatic, data-driven sublinks.
 */
import { safeHref } from "@/lib/home-content";

export const NAV_SETTING_KEY = "site_nav";
export const NAV_MODULE_IDS = ["conferences", "resources", "secretariat", "contact"] as const;
export type NavModuleId = (typeof NAV_MODULE_IDS)[number];
export const MAX_NAV_SUBLINKS = 3;

export interface NavLinkConfig {
  label: string;
  href: string;
}

export interface NavModuleConfig {
  id: NavModuleId;
  label: string;
  href: string;
  visible: boolean;
  /** Empty = use the automatic sublinks. */
  sublinks: NavLinkConfig[];
}

export interface NavConfig {
  modules: NavModuleConfig[];
  register_label: string;
}

export const DEFAULT_NAV: NavConfig = {
  modules: [
    { id: "conferences", label: "conferences", href: "/conferences", visible: true, sublinks: [] },
    { id: "resources", label: "resources", href: "/resources", visible: true, sublinks: [] },
    { id: "secretariat", label: "secretariat", href: "/secretariat", visible: true, sublinks: [] },
    { id: "contact", label: "contact", href: "/contact", visible: true, sublinks: [] },
  ],
  register_label: "Register Now",
};

const text = (v: unknown, fallback: string) =>
  typeof v === "string" && v.trim() ? v.trim() : fallback;

const obj = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};

/** Merge a stored JSON value over the defaults; order follows the stored array. */
export function parseNavConfig(raw: unknown): NavConfig {
  const root = obj(raw);
  const stored = Array.isArray(root.modules) ? root.modules.map(obj) : [];
  const seen = new Set<NavModuleId>();
  const modules: NavModuleConfig[] = [];

  for (const m of stored) {
    const def = DEFAULT_NAV.modules.find((d) => d.id === m.id);
    if (!def || seen.has(def.id)) continue;
    seen.add(def.id);
    const sublinks = (Array.isArray(m.sublinks) ? m.sublinks.map(obj) : [])
      .map((s) => ({ label: text(s.label, ""), href: safeHref(s.href, "") }))
      .filter((s) => s.label && s.href)
      .slice(0, MAX_NAV_SUBLINKS);
    modules.push({
      id: def.id,
      label: text(m.label, def.label),
      href: safeHref(m.href, def.href),
      visible: m.visible !== false,
      sublinks,
    });
  }
  // Any column missing from the stored value keeps its default, at the end.
  for (const def of DEFAULT_NAV.modules) if (!seen.has(def.id)) modules.push({ ...def });

  return { modules, register_label: text(root.register_label, DEFAULT_NAV.register_label) };
}
