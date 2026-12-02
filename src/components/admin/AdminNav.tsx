"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  Gavel,
  Images,
  LayoutDashboard,
  Menu,
  Newspaper,
  PenSquare,
  Radio,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { SignOutButton } from "@/components/admin/SignOutButton";

const EASE = [0.16, 1, 0.3, 1] as const;

export interface NavItem {
  href: string;
  label: string;
  icon: "overview" | "studio" | "press" | "chair" | "crisis" | "applications" | "media";
}
export interface NavSection {
  label: string;
  items: NavItem[];
}

const ICONS: Record<NavItem["icon"], LucideIcon> = {
  overview: LayoutDashboard,
  studio: PenSquare,
  press: Newspaper,
  chair: Gavel,
  crisis: Radio,
  applications: Users,
  media: Images,
};

function isActive(pathname: string, href: string) {
  return href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`);
}

function NavList({ sections, onNavigate }: { sections: NavSection[]; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin" className="space-y-6">
      {sections.map((section) => (
        <div key={section.label}>
          <p className="meta-mono mb-2 px-3 text-ink/45">{section.label}</p>
          <ul className="space-y-0.5">
            {section.items.map((item) => {
              const Icon = ICONS[item.icon];
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={`relative flex items-center gap-2.5 px-3 py-2 text-sm transition-colors duration-200 ${
                      active
                        ? "bg-primary/[0.06] font-semibold text-primary"
                        : "text-ink/75 hover:bg-ink/[0.04] hover:text-ink"
                    }`}
                  >
                    {active && <span aria-hidden="true" className="absolute inset-y-1 left-0 w-0.5 bg-primary" />}
                    <Icon size={15} aria-hidden="true" className="shrink-0" />
                    <span className="min-w-0 truncate">{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function AdminNav({
  sections,
  roleLabels,
  children,
}: {
  sections: NavSection[];
  roleLabels: string[];
  /** The page content. */
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const brand = (
    <Link href="/admin" className="block px-3">
      <span className="meta-mono block text-ink/50">Legacy MUN Society</span>
      <span className="mt-1 block font-serif text-xl font-normal uppercase text-ink">Admin</span>
      <span className="mt-2 block h-0.5 w-8 bg-accent" />
    </Link>
  );

  const footer = (
    <div className="space-y-3 border-t border-[color:var(--theme-border)] px-3 pt-4">
      <ul className="flex flex-wrap gap-1.5" aria-label="Your roles">
        {roleLabels.map((r) => (
          <li key={r} className="meta-mono border border-[color:var(--theme-border)] bg-canvas px-2 py-1 text-ink/65">
            {r}
          </li>
        ))}
      </ul>
      <div className="flex items-center gap-2">
        <SignOutButton />
        <Link href="/" className="meta-mono text-ink/55 underline-offset-4 decoration-accent hover:text-primary hover:underline">
          View site
        </Link>
      </div>
    </div>
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-dvh lg:grid lg:grid-cols-[232px_minmax(0,1fr)]">
        {/* Desktop sidebar */}
        <aside className="sticky top-0 hidden h-dvh flex-col gap-8 overflow-y-auto border-r border-[color:var(--theme-border)] bg-card py-6 lg:flex">
          {brand}
          <div className="flex-1">
            <NavList sections={sections} />
          </div>
          {footer}
        </aside>

        {/* Mobile top bar */}
        <div className="sticky top-0 z-40 flex items-center justify-between border-b border-[color:var(--theme-border)] bg-card px-4 py-2.5 lg:hidden">
          <Link href="/admin" className="font-serif text-lg font-normal text-primary">
            Admin
          </Link>
          <button
            type="button"
            aria-label="Open menu"
            aria-expanded={open}
            onClick={() => setOpen(true)}
            className="inline-flex h-9 w-9 items-center justify-center border border-[color:var(--theme-border)] text-ink/80"
          >
            <Menu size={17} />
          </button>
        </div>

        <AnimatePresence>
          {open && (
            <motion.div
              key={pathname}
              className="fixed inset-0 z-50 lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: EASE }}
            >
              <button
                type="button"
                aria-label="Close menu"
                className="absolute inset-0 bg-black/60"
                onClick={() => setOpen(false)}
              />
              <motion.div
                initial={{ x: -24 }}
                animate={{ x: 0 }}
                exit={{ x: -24 }}
                transition={{ duration: 0.25, ease: EASE }}
                className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col gap-8 overflow-y-auto border-r border-[color:var(--theme-border)] bg-card py-6"
              >
                <div className="flex items-start justify-between pr-3">
                  {brand}
                  <button
                    type="button"
                    aria-label="Close menu"
                    onClick={() => setOpen(false)}
                    className="inline-flex h-8 w-8 items-center justify-center text-ink/60"
                  >
                    <X size={16} />
                  </button>
                </div>
                <div className="flex-1">
                  <NavList sections={sections} onNavigate={() => setOpen(false)} />
                </div>
                {footer}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="min-w-0">{children}</div>
      </div>
    </MotionConfig>
  );
}
