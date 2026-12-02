import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import MaskedHeading from "@/components/motion/EditorialMotion";
import type {
  BlockBackground,
  BlockLayout,
  BlockSpacing,
  BlockStyle,
} from "@/types/database";

/* ------------------------------------------------------------------ */
/* Context passed to blocks that need event data                       */
/* ------------------------------------------------------------------ */

export interface BlockContext {
  eventId: string;
  eventSlug: string;
  /** Set on committee pages so data blocks default to that committee. */
  committeeId?: string | null;
}

/* ------------------------------------------------------------------ */
/* Safe links                                                          */
/* ------------------------------------------------------------------ */

/** Allows relative, hash, http(s), mailto and tel URLs; everything else is dropped. */
export function safeHref(href: string | null | undefined): string | null {
  if (!href) return null;
  const value = href.trim();
  if (value.startsWith("/") || value.startsWith("#")) return value;
  try {
    const url = new URL(value);
    return ["http:", "https:", "mailto:", "tel:"].includes(url.protocol) ? value : null;
  } catch {
    return null;
  }
}

interface SmartLinkProps {
  href: string;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}

/** next/link for internal paths, a plain anchor for external URLs. */
export function SmartLink({ href, className, style, children }: SmartLinkProps) {
  const safe = safeHref(href);
  if (!safe) return null;
  if (/^https?:\/\//i.test(safe)) {
    return (
      <a href={safe} className={className} style={style} target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    );
  }
  if (safe.startsWith("/")) {
    return (
      <Link href={safe} className={className} style={style}>
        {children}
      </Link>
    );
  }
  return (
    <a href={safe} className={className} style={style}>
      {children}
    </a>
  );
}

/* ------------------------------------------------------------------ */
/* Spacing, background, layout                                         */
/* ------------------------------------------------------------------ */

export const SECTION_SPACING: Record<BlockSpacing, string> = {
  compact: "py-8 md:py-10",
  normal: "py-12 md:py-16",
  spacious: "py-20 md:py-28",
};

export const HERO_SPACING: Record<BlockSpacing, string> = {
  compact: "py-10 md:py-14",
  normal: "py-16 md:py-24",
  spacious: "py-24 md:py-36",
};

export function surfaceStyle(background: BlockBackground | undefined): CSSProperties {
  switch (background) {
    case "card":
      return {
        background: "var(--theme-card)",
        borderTop: "1px solid var(--theme-border)",
        borderBottom: "1px solid var(--theme-border)",
      };
    case "tint":
      return {
        background: "color-mix(in srgb, var(--theme-primary) 5%, var(--theme-bg))",
      };
    default:
      return {};
  }
}

/**
 * Grid classes for a block's collection of items (cards, rows, images).
 * Children must be direct children of the grid element.
 */
export function itemGridClass(layout: BlockLayout): string {
  switch (layout) {
    case "1-col":
      return "grid grid-cols-1 gap-5";
    case "2-col-split":
      return "grid grid-cols-1 gap-5 sm:grid-cols-2";
    case "3-col-grid":
      return "grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3";
    case "asymmetric-broadsheet":
      return "grid grid-cols-1 gap-5 md:grid-cols-6 md:[&>*]:col-span-2 md:[&>*:first-child]:col-span-4";
  }
}

/* ------------------------------------------------------------------ */
/* BlockSection                                                        */
/* ------------------------------------------------------------------ */

interface BlockSectionProps {
  id?: string;
  layout: BlockLayout;
  style?: BlockStyle;
  eyebrow?: string;
  heading?: string;
  intro?: ReactNode;
  children: ReactNode;
}

/**
 * Common frame for content blocks: spacing, background, section heading, and
 * the `2-col-split` arrangement (sticky heading column + content column).
 * Other layouts are applied by the block to its own items via `itemGridClass`.
 */
export function BlockSection({
  id,
  layout,
  style,
  eyebrow,
  heading,
  intro,
  children,
}: BlockSectionProps) {
  const header =
    heading || eyebrow ? (
      <header>
        {eyebrow && <p className="meta-mono mb-3 text-ink/60">{eyebrow}</p>}
        {heading && (
          <MaskedHeading
            as="h2"
            lines={heading}
            className="font-serif text-3xl font-normal text-primary md:text-4xl"
          />
        )}
        <div
          aria-hidden="true"
          className="mt-5 h-0.5 w-12"
          style={{ background: "var(--theme-accent)" }}
        />
        {intro && <div className="mt-5 text-base leading-relaxed text-ink/75">{intro}</div>}
      </header>
    ) : null;

  const split = layout === "2-col-split" && header !== null;

  return (
    <section
      id={id}
      className={SECTION_SPACING[style?.spacing ?? "normal"]}
      style={surfaceStyle(style?.background)}
    >
      <div className="mx-auto w-full max-w-7xl px-5 md:px-8">
        {split ? (
          <div className="grid gap-10 md:grid-cols-12">
            <div className="md:sticky md:top-24 md:col-span-4 md:self-start">{header}</div>
            <div className="md:col-span-8">{children}</div>
          </div>
        ) : (
          <>
            {header && <div className="mb-10 max-w-3xl">{header}</div>}
            {children}
          </>
        )}
      </div>
    </section>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <p className="surface-card meta-mono px-6 py-10 text-center text-ink/60">{children}</p>
  );
}
