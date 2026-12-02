"use client";

import { Children, type ComponentPropsWithoutRef, type ReactNode } from "react";
import { motion, useReducedMotion, type Transition, type Variants } from "framer-motion";

const EASE = [0.16, 1, 0.3, 1] as const;

/* ------------------------------------------------------------------ */
/* MaskedHeading                                                       */
/* ------------------------------------------------------------------ */

type HeadingTag = "h1" | "h2" | "h3" | "h4" | "p" | "div";

interface MaskedHeadingProps {
  /** One entry per visual line, or a string split on "\n". */
  lines: string[] | string;
  as?: HeadingTag;
  className?: string;
  lineClassName?: string;
}

const lineVariants = (reduce: boolean): Variants => ({
  hidden: reduce ? { opacity: 0 } : { y: 40, opacity: 0 },
  visible: {
    ...(reduce ? {} : { y: 0 }),
    opacity: 1,
    transition: { duration: reduce ? 0.2 : 0.7, ease: EASE },
  },
});

export default function MaskedHeading({ lines, as = "h2", className, lineClassName }: MaskedHeadingProps) {
  const reduce = useReducedMotion() ?? false;
  const list = Array.isArray(lines) ? lines : lines.split("\n");

  const container: Variants = {
    hidden: {},
    visible: { transition: { staggerChildren: reduce ? 0 : 0.08 } },
  };

  const MotionTag =
    as === "h1"
      ? motion.h1
      : as === "h3"
        ? motion.h3
        : as === "h4"
          ? motion.h4
          : as === "p"
            ? motion.p
            : as === "div"
              ? motion.div
              : motion.h2;

  return (
    <MotionTag
      className={className}
      variants={container}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.2 }}
    >
      {list.map((line, i) => (
        <span key={i} className="block overflow-hidden">
          <motion.span className={`block ${lineClassName ?? ""}`} variants={lineVariants(reduce)}>
            {line}
          </motion.span>
        </span>
      ))}
    </MotionTag>
  );
}

/* ------------------------------------------------------------------ */
/* EditorialRule                                                       */
/* ------------------------------------------------------------------ */

interface EditorialRuleProps {
  /** `hairline`: 1px #E2E8F0. `accent`: 2px #689F38. */
  variant?: "hairline" | "accent";
  /** `dark` swaps the hairline for the navy-band border color used on hub pages. */
  tone?: "light" | "dark";
  className?: string;
}

export function EditorialRule({ variant = "hairline", tone = "light", className }: EditorialRuleProps) {
  const reduce = useReducedMotion() ?? false;
  const accent = variant === "accent";
  const transition: Transition = { duration: reduce ? 0 : 0.9, ease: EASE };

  return (
    <motion.div
      role="presentation"
      aria-hidden="true"
      className={`w-full origin-left ${className ?? ""}`}
      style={{
        height: accent ? 2 : 1,
        backgroundColor: accent
          ? "var(--theme-accent, #689F38)"
          : tone === "dark"
            ? "#255A91"
            : "var(--theme-border, #E2E8F0)",
      }}
      initial={{ scaleX: reduce ? 1 : 0 }}
      whileInView={{ scaleX: 1 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={transition}
    />
  );
}

/* ------------------------------------------------------------------ */
/* PortraitFrame                                                       */
/* ------------------------------------------------------------------ */

interface PortraitFrameProps {
  children: ReactNode;
  className?: string;
}

/** Fixed 4:5 frame; the child (usually an image) zooms on hover. */
export function PortraitFrame({ children, className }: PortraitFrameProps) {
  const reduce = useReducedMotion() ?? false;
  const normalized = Children.toArray(children).filter(Boolean);

  return (
    <motion.div
      className={`relative aspect-[4/5] w-full overflow-hidden ${className ?? ""}`}
      initial="rest"
      whileHover={reduce ? "rest" : "hover"}
    >
      <motion.div
        className="absolute inset-0 [&>*]:h-full [&>*]:w-full [&>*]:object-cover"
        variants={{ rest: { scale: 1 }, hover: { scale: 1.03 } }}
        transition={{ duration: 0.18, ease: EASE }}
      >
        <motion.div initial={false}>
          {normalized.length === 0 ? (
            <div className="flex h-full items-center justify-center bg-[#F9F8F6] text-ink/30 text-sm">
              Add an image here
            </div>
          ) : (
            normalized
          )}
        </motion.div>
      </motion.div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* EditorialButton                                                     */
/* ------------------------------------------------------------------ */

type EditorialButtonProps = Omit<
  ComponentPropsWithoutRef<typeof motion.button>,
  "whileTap" | "transition"
>;

export function EditorialButton({ children, ...props }: EditorialButtonProps) {
  const reduce = useReducedMotion() ?? false;

  return (
    <motion.button
      {...props}
      whileTap={reduce ? undefined : { scale: 0.98 }}
      transition={{ duration: 0.18, ease: EASE }}
    >
      {children}
    </motion.button>
  );
}
