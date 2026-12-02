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
  /** `dark` matches the navy hub pages; `light` (default) follows the event theme tokens. */
  tone?: "light" | "dark";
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
  tone = "light",
}: ComingSoonStateProps) {
  const dark = tone === "dark";
  return (
    <section className="mx-auto w-full max-w-4xl px-5 py-16 md:px-8 md:py-24">
      <div
        className={`border p-8 md:p-12 ${
          dark ? "border-[#255A91] bg-[#0B335E]" : "border-[#E2E8F0] bg-[#F9F8F6]"
        }`}
      >
        <p
          className={
            dark
              ? "font-sans text-[13px] font-medium tracking-[0.02em] text-[#B5E582]"
              : "meta-mono text-ink/60"
          }
        >
          {eyebrow}
        </p>
        <h1
          className={`mt-3 font-serif text-3xl md:text-5xl ${
            dark ? "font-normal text-[#EEF5FC]" : "font-bold text-primary"
          }`}
        >
          {title}
        </h1>
        <div aria-hidden="true" className={`mt-6 h-0.5 w-16 ${dark ? "bg-[#88C64B]" : "bg-accent"}`} />
        <p
          className={`mt-6 max-w-2xl text-base leading-relaxed md:text-lg ${
            dark ? "text-[#C6DEF5]" : "text-ink/80"
          }`}
        >
          {message}
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-4">
          <Link
            href={primaryHref}
            className={`inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold transition-colors ${
              dark
                ? "rounded-sm bg-[#EEF5FC] text-[#092C52] hover:bg-[#D5E7FA]"
                : "bg-primary text-white transition-opacity hover:opacity-90"
            }`}
          >
            {primaryLabel}
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
          <Link
            href={secondaryHref}
            className={`px-5 py-2.5 text-sm font-semibold transition-colors ${
              dark
                ? "rounded-sm border border-white/20 bg-white/[0.06] text-[#EEF5FC] hover:border-white/35 hover:bg-white/[0.11]"
                : "border border-[#E2E8F0] bg-white text-ink hover:border-primary/40 hover:text-primary"
            }`}
          >
            {secondaryLabel}
          </Link>
        </div>
      </div>
    </section>
  );
}
