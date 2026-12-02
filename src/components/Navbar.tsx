"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Menu, X , ArrowUpRight} from "lucide-react";
import { titleCase } from "@/lib/title-case";

const EASE = [0.16, 1, 0.3, 1] as const;

export type NavModule = {
  id: string;
  label: string;
  href: string;
  sublinks: { label: string; href: string }[];
  icon: "conferences" | "resources" | "secretariat" | "contact" | "custom";
};

const DEFAULT_MODULES: NavModule[] = [
  {
    id: "conferences",
    label: "Conferences",
    href: "/conferences",
    sublinks: [{ label: "All sessions", href: "/conferences" }],
    icon: "conferences",
  },
  {
    id: "resources",
    label: "Resources",
    href: "/resources",
    sublinks: [{ label: "All resources", href: "/resources" }],
    icon: "resources",
  },
  {
    id: "secretariat",
    label: "Secretariat",
    href: "/secretariat",
    sublinks: [{ label: "Leadership", href: "/secretariat" }],
    icon: "secretariat",
  },
  {
    id: "contact",
    label: "Contact",
    href: "/contact",
    sublinks: [
      { label: "Inquiries", href: "/contact" },
      { label: "Home", href: "/" },
    ],
    icon: "contact",
  },
];

function ModuleIcon({ type, active }: { type: NavModule["icon"]; active: boolean }) {
  const stroke = active ? "#A6DB70" : "#9EC9F5";
  if (type === "conferences") {
    return (
      <svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true">
        <rect x="3" y="4" width="22" height="14" stroke={stroke} strokeWidth="1.35" />
        <line x1="14" y1="18" x2="14" y2="24" stroke={stroke} strokeWidth="1.35" />
        <line x1="8" y1="24" x2="20" y2="24" stroke={stroke} strokeWidth="1.35" />
        <circle cx="14" cy="11" r="2.5" stroke="#689F38" strokeWidth="1.35" />
      </svg>
    );
  }
  if (type === "resources") {
    return (
      <svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true">
        <path d="M5 5H17L22 10V23H5V5Z" stroke={stroke} strokeWidth="1.35" />
        <path d="M17 5V10H22" stroke={stroke} strokeWidth="1.35" />
        <line x1="8.5" y1="14" x2="18.5" y2="14" stroke="#689F38" strokeWidth="1.5" />
        <line x1="8.5" y1="18" x2="15.5" y2="18" stroke={stroke} strokeWidth="1.35" />
      </svg>
    );
  }
  if (type === "secretariat") {
    return (
      <svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true">
        <polygon points="14,3 24,9 24,19 14,25 4,19 4,9" stroke={stroke} strokeWidth="1.35" />
        <circle cx="14" cy="14" r="4" stroke="#689F38" strokeWidth="1.35" />
      </svg>
    );
  }
  if (type === "custom") {
    return (
      <svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true">
        <polygon points="14,4 24,14 14,24 4,14" stroke={stroke} strokeWidth="1.35" />
        <circle cx="14" cy="14" r="2.5" stroke="#689F38" strokeWidth="1.35" />
      </svg>
    );
  }
  return (
    <svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <rect x="4" y="6" width="20" height="16" stroke={stroke} strokeWidth="1.35" />
      <polyline points="4,7 14,15 24,7" stroke="#689F38" strokeWidth="1.35" />
    </svg>
  );
}

function EmblemMark() {
  const [missing, setMissing] = useState(false);

  if (missing) {
    return (
      <div className="flex h-10 w-10 items-center justify-center border border-[#A6DB70]/50 bg-[#0B2D52] font-mono text-xs font-semibold text-[#EAF3FC]">
        LSB
      </div>
    );
  }

  return (
    <img
      src="/emblem.png"
      alt="Legacy MUN Society emblem"
      onError={() => setMissing(true)}
      className="h-10 w-10 object-contain"
    />
  );
}

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

export function Navbar({
  modules: rawModules = DEFAULT_MODULES,
  registerHref = "/conferences",
  registerLabel = "Register Now",
}: {
  modules?: NavModule[];
  registerHref?: string;
  registerLabel?: string;
}) {
  // Every menu label (not the register button) is title-cased at render time,
  // so stored or database-driven lowercase values are corrected automatically.
  const modules = rawModules.map((m) => ({
    ...m,
    label: titleCase(m.label),
    sublinks: m.sublinks.map((s) => ({ ...s, label: titleCase(s.label) })),
  }));
  const pathname = usePathname();
  const reduce = useReducedMotion() ?? false;
  const [openAt, setOpenAt] = useState<string | null>(null);
  const open = openAt === pathname;
  const setOpen = (next: boolean) => setOpenAt(next ? pathname : null);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  if (pathname.startsWith("/admin") || pathname.startsWith("/events")) return null;

  return (
    <>
    <header className="sticky top-0 z-50 border-b border-[#255A91] shadow-[0_6px_24px_rgba(4,18,36,0.45)] bg-[#0B335E]/95 text-[#E8F1FA] backdrop-blur-md">
      <div className="mx-auto flex max-w-[1600px] items-stretch justify-between">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2.5 border-r border-[#255A91] px-3 py-3 transition-colors hover:bg-[#114276] sm:gap-3 sm:px-4 md:px-5"
          aria-label="Legacy MUN Society home"
        >
          <EmblemMark />
          <span className="font-sans text-base font-medium leading-[1.05] sm:text-lg tracking-[-0.01em] text-[#EEF5FC]">
            Legacy MUN
            <br />
            Society
          </span>
        </Link>

        <nav aria-label="Primary" className="hidden flex-1 items-stretch lg:flex">
          {modules.map((mod) => {
            const active = isActive(pathname, mod.href);
            return (
              <div
                key={mod.id}
                className={`group flex flex-1 items-start gap-3.5 border-r border-[#255A91] px-4 py-3 transition-colors ${
                  active ? "bg-[#1565B4]/45" : "hover:bg-[#103E70]"
                }`}
              >
                <Link href={mod.href} className="mt-0.5 shrink-0">
                  <ModuleIcon type={mod.icon} active={active} />
                </Link>
                <div className="min-w-0">
                  <Link
                    href={mod.href}
                    aria-current={active ? "page" : undefined}
                    className={`block font-sans text-[19px] font-normal leading-none tracking-[-0.01em] transition-colors ${
                      active ? "text-[#B5E582]" : "text-[#EEF5FC] group-hover:text-[#A9D3FD]"
                    }`}
                  >
                    {mod.label}
                  </Link>
                  <ul className="mt-2 min-h-[42px] space-y-0.5">
                    {mod.sublinks.map((sub) => (
                      <li key={sub.label}>
                        <Link
                          href={sub.href}
                          className="block truncate font-sans text-[13px] leading-tight text-[#9CC5F0] transition-colors hover:text-[#B5E582]"
                        >
                          {sub.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            );
          })}
        </nav>

        <div className="hidden self-stretch md:flex">
          <Link
            href={registerHref}
            className="group flex h-full w-full shrink-0 items-center gap-2 border-l border-[#255A91] bg-[#EEF5FC] px-6 font-sans text-[13px] font-semibold tracking-[0.01em] text-[#092C52] transition-colors hover:bg-[#D5E7FA]"
          >
            <span>{registerLabel}</span>
            <ArrowUpRight
              size={15}
              className="transition-transform duration-200 group-hover:translate-x-[2px] group-hover:-translate-y-[2px]"
            />
          </Link>
        </div>

        <button
          type="button"
          className="flex min-w-14 items-center justify-center px-4 text-[#EEF5FC] lg:hidden"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="mobile-drawer"
          onClick={() => setOpen(!open)}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

    </header>

    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="fixed inset-0 top-[65px] z-40 bg-[#041224]/80 lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.2, ease: EASE }}
            onClick={() => setOpen(false)}
          />
          <motion.nav
            id="mobile-drawer"
            aria-label="Mobile"
            className="fixed bottom-0 right-0 top-[65px] z-50 flex w-[88%] max-w-sm flex-col overflow-y-auto overscroll-contain border-l border-[#255A91] bg-[#0B335E] px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-5 lg:hidden"
            initial={{ x: reduce ? 0 : "100%", opacity: reduce ? 0 : 1 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: reduce ? 0 : "100%", opacity: reduce ? 0 : 1 }}
            transition={{ duration: reduce ? 0.15 : 0.4, ease: EASE }}
          >
            <ul className="divide-y divide-[#255A91] border-y border-[#255A91]">
              {modules.map((mod) => {
                const active = isActive(pathname, mod.href);
                return (
                  <li key={mod.id} className="py-3.5">
                    <Link
                      href={mod.href}
                      onClick={() => setOpen(false)}
                      className={`block py-1 font-sans text-2xl tracking-[-0.01em] ${
                        active ? "text-[#B5E582]" : "text-[#EEF5FC]"
                      }`}
                    >
                      {mod.label}
                    </Link>
                    <div className="mt-2 flex flex-wrap gap-3">
                      {mod.sublinks.map((sub) => (
                        <Link
                          key={sub.label}
                          href={sub.href}
                          onClick={() => setOpen(false)}
                          className="py-1.5 font-sans text-sm text-[#9CC5F0] hover:text-[#B5E582]"
                        >
                          {sub.label}
                        </Link>
                      ))}
                    </div>
                  </li>
                );
              })}
            </ul>
            <Link
              href={registerHref}
              onClick={() => setOpen(false)}
              className="mt-6 flex items-center justify-center gap-2 bg-[#EEF5FC] px-6 py-4 font-sans text-sm font-semibold text-[#092C52] transition-colors hover:bg-[#D5E7FA]"
            >
              <span>{registerLabel}</span>
              <ArrowUpRight size={16} />
            </Link>
          </motion.nav>
        </>
      )}
    </AnimatePresence>
    </>
  );
}
