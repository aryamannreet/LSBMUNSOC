import Link from "next/link";
import { ArrowRight } from "lucide-react";

interface ComingSoonStateProps {
  eyebrow?: string;
  title?: string;
  message?: string;
  primaryHref?: string;
  primaryLabel?: string;
  secondaryHref?: string;
  secondaryLabel?: string;
}

/**
 * Calm editorial empty state shown when a page has no published Supabase
 * content yet. Intentionally avoids error/404 framing.
 */
export function ComingSoonState({
  eyebrow = "Upcoming",
  title = "Information will be available soon",
  message = "Details for this page have not been published yet. Please check back later.",
  primaryHref = "/conferences",
  primaryLabel = "Browse conferences",
  secondaryHref = "/",
  secondaryLabel = "Return home",
}: ComingSoonStateProps) {
  return (
    <section className="mx-auto w-full max-w-4xl px-5 py-16 md:px-8 md:py-24">
      <div className="border border-[#E2E8F0] bg-[#F9F8F6] p-8 md:p-12">
        <p className="meta-mono text-ink/60">{eyebrow}</p>
        <h1 className="mt-3 font-serif text-3xl font-bold text-primary md:text-5xl">{title}</h1>
        <div aria-hidden="true" className="mt-6 h-0.5 w-16 bg-accent" />
        <p className="mt-6 max-w-2xl text-base leading-relaxed text-ink/80 md:text-lg">{message}</p>
        <div className="mt-8 flex flex-wrap items-center gap-4">
          <Link
            href={primaryHref}
            className="inline-flex items-center gap-2 bg-primary px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
          >
            {primaryLabel}
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
          <Link
            href={secondaryHref}
            className="border border-[#E2E8F0] bg-white px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-primary/40 hover:text-primary"
          >
            {secondaryLabel}
          </Link>
        </div>
      </div>
    </section>
  );
}
