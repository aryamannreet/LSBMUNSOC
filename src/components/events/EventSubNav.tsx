"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronDown, Menu, X } from "lucide-react";

const EASE = [0.16, 1, 0.3, 1] as const;

export interface SubNavLink {
  href: string;
  label: string;
}

interface Props {
  homeHref: string;
  eventName: string;
  links: SubNavLink[];
  dropdownLabel: string;
  dropdownLinks: SubNavLink[];
  registration: { href: string } | null;
}

export function EventSubNav({
  homeHref,
  eventName,
  links,
  dropdownLabel,
  dropdownLinks,
  registration,
}: Props) {
  const pathname = usePathname();
  const reduce = useReducedMotion() ?? false;
  // Menus count as open only for the path they were opened on, so navigating closes them.
  const [menuAt, setMenuAt] = useState<string | null>(null);
  const [mobileAt, setMobileAt] = useState<string | null>(null);
  const menuOpen = menuAt === pathname;
  const mobileOpen = mobileAt === pathname;
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointer = (e: PointerEvent) => {
      if (!dropdownRef.current?.contains(e.target as Node)) setMenuAt(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuAt(null);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const isActive = (href: string) =>
    href === homeHref ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
  const dropdownActive = dropdownLinks.some((l) => isActive(l.href));

  const linkClass = (active: boolean) =>
    `relative py-5 text-sm font-medium transition-colors duration-200 ${
      active ? "text-primary" : "text-ink/70 hover:text-ink"
    }`;

  const activeBar = (
    <motion.span
      layoutId="event-nav-active"
      className="absolute inset-x-0 bottom-[-1px] h-0.5 bg-primary"
      transition={{ duration: reduce ? 0 : 0.4, ease: EASE }}
    />
  );

  const cta = registration && (
    <Link
      href={registration.href}
      className="inline-flex items-center rounded-sm bg-primary px-4 py-2 text-sm font-semibold text-white transition-opacity duration-200 hover:opacity-90"
    >
      Register
    </Link>
  );

  return (
    <header
      className="sticky top-0 z-50 backdrop-blur-md"
      style={{
        background: "color-mix(in srgb, var(--theme-bg) 88%, transparent)",
        borderBottom: "1px solid var(--theme-border)",
      }}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-5 md:px-8">
        <div className="flex min-w-0 items-center gap-4">
          <Link
            href="/"
            className="meta-mono shrink-0 py-3 text-ink/60 transition-colors duration-200 hover:text-ink"
          >
            <span aria-hidden="true">←</span> Legacy MUNSoc
          </Link>
          <span aria-hidden="true" className="hidden h-5 w-px bg-hairline sm:block" />
          <Link
            href={homeHref}
            className="hidden truncate font-serif text-lg font-normal text-primary sm:block"
          >
            {eventName}
          </Link>
        </div>

        <nav aria-label={`${eventName} pages`} className="hidden items-center gap-7 md:flex">
          {links.map((l) => {
            const active = isActive(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={linkClass(active)}
              >
                {l.label}
                {active && activeBar}
              </Link>
            );
          })}

          {dropdownLinks.length > 0 && (
            <div ref={dropdownRef} className="relative">
              <button
                type="button"
                aria-expanded={menuOpen}
                aria-haspopup="true"
                onClick={() => setMenuAt(menuOpen ? null : pathname)}
                className={`${linkClass(dropdownActive)} inline-flex items-center gap-1`}
              >
                {dropdownLabel}
                <ChevronDown
                  size={14}
                  aria-hidden="true"
                  className={`transition-transform duration-200 ${menuOpen ? "rotate-180" : ""}`}
                />
                {dropdownActive && activeBar}
              </button>
              <AnimatePresence>
                {menuOpen && (
                  <motion.ul
                    className="surface-card absolute right-0 top-full z-10 max-h-[70vh] w-72 overflow-y-auto py-2"
                    initial={{ opacity: 0, y: reduce ? 0 : -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: reduce ? 0 : 0.25, ease: EASE }}
                  >
                    {dropdownLinks.map((l) => (
                      <li key={l.href}>
                        <Link
                          href={l.href}
                          aria-current={isActive(l.href) ? "page" : undefined}
                          className="block px-4 py-2.5 text-sm text-ink/80 transition-colors duration-200 hover:text-primary aria-[current=page]:text-primary"
                        >
                          {l.label}
                        </Link>
                      </li>
                    ))}
                  </motion.ul>
                )}
              </AnimatePresence>
            </div>
          )}
        </nav>

        <div className="flex items-center gap-3">
          <div className="hidden md:block">{cta}</div>
          <button
            type="button"
            className="-mr-3 p-3 text-ink md:hidden"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            onClick={() => setMobileAt(mobileOpen ? null : pathname)}
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            aria-label={`${eventName} pages`}
            className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t-hairline md:hidden"
            style={{ background: "var(--theme-bg)" }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.25, ease: EASE }}
          >
            <div className="space-y-1 px-5 py-4">
              <p className="font-serif text-lg font-normal text-primary">{eventName}</p>
              {links.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  aria-current={isActive(l.href) ? "page" : undefined}
                  className="block py-2.5 text-base text-ink/80 aria-[current=page]:font-semibold aria-[current=page]:text-primary"
                >
                  {l.label}
                </Link>
              ))}
              {dropdownLinks.length > 0 && (
                <>
                  <p className="meta-mono pt-4 text-ink/60">{dropdownLabel}</p>
                  {dropdownLinks.map((l) => (
                    <Link
                      key={l.href}
                      href={l.href}
                      aria-current={isActive(l.href) ? "page" : undefined}
                      className="block py-2 pl-3 text-sm text-ink/80 aria-[current=page]:font-semibold aria-[current=page]:text-primary"
                    >
                      {l.label}
                    </Link>
                  ))}
                </>
              )}
              {registration && <div className="pt-4">{cta}</div>}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
