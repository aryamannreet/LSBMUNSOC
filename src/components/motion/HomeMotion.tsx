"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion, useScroll, useTransform, type Variants } from "framer-motion";

/** Same single easing used across the site. No springs. */
const EASE = [0.16, 1, 0.3, 1] as const;

/* ------------------------------------------------------------------ */
/* Hero: plays on load                                                 */
/* ------------------------------------------------------------------ */

/** Headline lines that slide up out of a mask, staggered. Each line keeps its own color class. */
export function HeroLines({
  lines,
  className,
}: {
  lines: { text: string; className?: string }[];
  className?: string;
}) {
  const reduce = useReducedMotion() ?? false;
  const container: Variants = {
    hidden: {},
    visible: { transition: { staggerChildren: reduce ? 0 : 0.09, delayChildren: reduce ? 0 : 0.05 } },
  };
  const line: Variants = {
    hidden: reduce ? { opacity: 0 } : { y: "105%", opacity: 0 },
    visible: {
      ...(reduce ? {} : { y: "0%" }),
      opacity: 1,
      transition: { duration: reduce ? 0.2 : 0.75, ease: EASE },
    },
  };

  return (
    <motion.h1 className={className} variants={container} initial="hidden" animate="visible">
      {lines.map((l, i) => (
        <span key={i} className="block overflow-hidden">
          <motion.span className={`block ${l.className ?? ""}`} variants={line}>
            {l.text}
          </motion.span>
        </span>
      ))}
    </motion.h1>
  );
}

/** Fade + small rise on load, after `delay` seconds. */
export function HeroFade({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const reduce = useReducedMotion() ?? false;
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: reduce ? 0 : 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduce ? 0.2 : 0.7, ease: EASE, delay: reduce ? 0 : delay }}
    >
      {children}
    </motion.div>
  );
}

/**
 * Statue wrapper: slow fade-in on load, then a very subtle parallax (drifts down by at
 * most `distance` px over the first 600px of scroll, so it trails the page). No motion
 * at all when the user prefers reduced motion.
 */
export function HeroParallax({
  children,
  className,
  distance = 32,
}: {
  children: ReactNode;
  className?: string;
  distance?: number;
}) {
  const reduce = useReducedMotion() ?? false;
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 600], [0, reduce ? 0 : distance]);

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: reduce ? 0 : 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduce ? 0.2 : 1.1, ease: EASE, delay: reduce ? 0 : 0.25 }}
    >
      <motion.div style={{ y }} className="h-full w-full will-change-transform">
        {children}
      </motion.div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Scroll reveals                                                      */
/* ------------------------------------------------------------------ */

const VIEWPORT = { once: true, amount: 0.15, margin: "0px 0px -8% 0px" } as const;

/** Fades and rises 16px when it scrolls into view. Plays once. */
export function Reveal({ children, className }: { children: ReactNode; className?: string }) {
  const reduce = useReducedMotion() ?? false;
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: reduce ? 0 : 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={VIEWPORT}
      transition={{ duration: reduce ? 0.2 : 0.7, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

/** Container that staggers its `StaggerItem` children as it scrolls into view. */
export function Stagger({
  children,
  className,
  gap = 0.1,
}: {
  children: ReactNode;
  className?: string;
  gap?: number;
}) {
  const reduce = useReducedMotion() ?? false;
  return (
    <motion.div
      className={className}
      initial="hidden"
      whileInView="visible"
      viewport={VIEWPORT}
      variants={{ hidden: {}, visible: { transition: { staggerChildren: reduce ? 0 : gap } } }}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className }: { children: ReactNode; className?: string }) {
  const reduce = useReducedMotion() ?? false;
  return (
    <motion.div
      className={className}
      variants={{
        hidden: { opacity: 0, y: reduce ? 0 : 16 },
        visible: { opacity: 1, y: 0, transition: { duration: reduce ? 0.2 : 0.7, ease: EASE } },
      }}
    >
      {children}
    </motion.div>
  );
}

/** Thin accent rule that draws from left to right when it scrolls into view. */
export function DrawRule({ className }: { className?: string }) {
  const reduce = useReducedMotion() ?? false;
  return (
    <motion.div
      aria-hidden="true"
      className={`origin-left ${className ?? ""}`}
      initial={{ scaleX: reduce ? 1 : 0 }}
      whileInView={{ scaleX: 1 }}
      viewport={VIEWPORT}
      transition={{ duration: reduce ? 0 : 0.9, ease: EASE, delay: reduce ? 0 : 0.25 }}
    />
  );
}
