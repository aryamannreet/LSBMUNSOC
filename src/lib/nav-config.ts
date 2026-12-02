/**
 * Editable main-menu settings. Stored as one public row in `society_settings`
 * (key = NAV_SETTING_KEY) and edited from Studio > Global Society > Menu.
 * Falls back to DEFAULT_NAV when no row exists.
 *
 * Once the menu has been saved, the stored list is the whole menu: columns can
 * be renamed, relinked, hidden, reordered, deleted, and new ones added. The four
 * built-in columns keep their icons and automatic, data-driven sublinks when
 * they have no custom sublinks; added columns use a generic icon.
 */
import { safeHref } from "@/lib/home-content";

export const NAV_SETTING_KEY = "site_nav";
export const NAV_MODULE_IDS = ["conferences", "resources", "secretariat", "contact"] as const;
/** Built-in ids are fixed; added columns get a `custom-` id. */
export type NavModuleId = string;
export const MAX_NAV_MODULES = 8;
export const isBuiltInNavId = (id: string) => (NAV_MODULE_IDS as readonly string[]).includes(id);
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
    { id: "conferences", label: "Conferences", href: "/conferences", visible: true, sublinks: [] },
    { id: "resources", label: "Resources", href: "/resources", visible: true, sublinks: [] },
    { id: "secretariat", label: "Secretariat", href: "/secretariat", visible: true, sublinks: [] },
    { id: "contact", label: "Contact", href: "/contact", visible: true, sublinks: [] },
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
  if (!Array.isArray(root.modules)) {
    return {
      modules: DEFAULT_NAV.modules.map((m) => ({ ...m })),
      register_label: text(root.register_label, DEFAULT_NAV.register_label),
    };
  }

  const seen = new Set<string>();
  const modules: NavModuleConfig[] = [];
  for (const m of root.modules.map(obj)) {
    const id = typeof m.id === "string" ? m.id : "";
    if (seen.has(id)) continue;
    const def = DEFAULT_NAV.modules.find((d) => d.id === id);
    const custom = !def && /^custom-[a-z0-9-]{1,40}$/.test(id);
    if (!def && !custom) continue;
    seen.add(id);
    const sublinks = (Array.isArray(m.sublinks) ? m.sublinks.map(obj) : [])
      .map((s) => ({ label: text(s.label, ""), href: safeHref(s.href, "") }))
      .filter((s) => s.label && s.href)
      .slice(0, MAX_NAV_SUBLINKS);
    modules.push({
      id,
      label: text(m.label, def?.label ?? "Link"),
      href: safeHref(m.href, def?.href ?? "/"),
      visible: m.visible !== false,
      sublinks,
    });
    if (modules.length >= MAX_NAV_MODULES) break;
  }

  return { modules, register_label: text(root.register_label, DEFAULT_NAV.register_label) };
}
