import { ArrowRight } from "lucide-react";
import MaskedHeading from "@/components/motion/EditorialMotion";
import { LiveDot } from "@/components/hub/LiveDot";
import type { HeroBlock as HeroBlockConfig, HeroBlockProps } from "@/types/database";
import { HERO_SPACING, SmartLink, safeHref, surfaceStyle } from "./shared";

function Cta({ props, inverse = false }: { props: HeroBlockProps; inverse?: boolean }) {
  if (!props.cta_label || !props.cta_href || !safeHref(props.cta_href)) return null;
  return (
    <SmartLink
      href={props.cta_href}
      className="inline-flex items-center gap-2 rounded-sm px-6 py-3 text-sm font-semibold transition-opacity duration-200 hover:opacity-90"
      style={
        inverse
          ? { background: "#FFFFFF", color: "var(--theme-primary)" }
          : { background: "var(--theme-primary)", color: "#FFFFFF" }
      }
    >
      {props.cta_label}
      <ArrowRight size={16} aria-hidden="true" />
    </SmartLink>
  );
}

function MetaList({
  meta,
  inverse = false,
  row = false,
}: {
  meta: NonNullable<HeroBlockProps["meta"]>;
  inverse?: boolean;
  row?: boolean;
}) {
  if (meta.length === 0) return null;
  return (
    <dl className={row ? "flex flex-wrap gap-x-10 gap-y-4" : "space-y-5"}>
      {meta.map((m) => (
        <div key={`${m.label}-${m.value}`}>
          <dt className={`meta-mono ${inverse ? "text-white/70" : "text-ink/60"}`}>{m.label}</dt>
          <dd className="mt-1 font-serif text-lg">{m.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Rule({ centered = false }: { centered?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={`h-0.5 w-16 ${centered ? "mx-auto" : ""}`}
      style={{ background: "var(--theme-accent)" }}
    />
  );
}

function Live({ props, light = false }: { props: HeroBlockProps; light?: boolean }) {
  if (!props.show_live_indicator) return null;
  return (
    <div className={light ? "inline-block bg-white px-3 py-1.5" : ""}>
      <LiveDot label="Live now" />
    </div>
  );
}

export function HeroBlock({ block }: { block: HeroBlockConfig }) {
  const p = block.props;
  const variant = p.variant ?? "asymmetric-broadsheet";
  const pad = HERO_SPACING[block.style?.spacing ?? "normal"];
  const meta = p.meta ?? [];
  const image = safeHref(p.background_image_url);

  if (variant === "full-bleed-banner") {
    return (
      <section
        className={`relative isolate overflow-hidden text-white ${pad}`}
        style={{ background: "var(--theme-primary)" }}
      >
        {image && (
          // eslint-disable-next-line @next/next/no-img-element -- editor-supplied remote URL
          <img src={image} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover" />
        )}
        {image && <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[#0F172A]/60" />}
        <div className="mx-auto w-full max-w-7xl px-5 md:px-8">
          <div className="max-w-3xl">
            {p.eyebrow && <p className="meta-mono mb-5 text-white/80">{p.eyebrow}</p>}
            <MaskedHeading
              as="h1"
              lines={p.heading}
              className="font-serif text-5xl font-normal leading-[1.05] md:text-7xl"
            />
            <div className="mt-8">
              <Rule />
            </div>
            {p.subheading && (
              <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/90">{p.subheading}</p>
            )}
            <div className="mt-8 flex flex-wrap items-center gap-6">
              <Cta props={p} inverse />
              <Live props={p} light />
            </div>
            {meta.length > 0 && (
              <div className="mt-12 border-t border-white/25 pt-6">
                <MetaList meta={meta} inverse row />
              </div>
            )}
          </div>
        </div>
      </section>
    );
  }

  if (variant === "centered-editorial") {
    return (
      <section className={pad} style={surfaceStyle(block.style?.background)}>
        <div className="mx-auto w-full max-w-4xl px-5 text-center md:px-8">
          {p.eyebrow && <p className="meta-mono mb-5 text-ink/60">{p.eyebrow}</p>}
          <MaskedHeading
            as="h1"
            lines={p.heading}
            className="font-serif text-5xl font-normal leading-[1.05] text-primary md:text-7xl"
          />
          <div className="mt-8">
            <Rule centered />
          </div>
          {p.subheading && (
            <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-ink/80">
              {p.subheading}
            </p>
          )}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-6">
            <Cta props={p} />
            <Live props={p} />
          </div>
          {meta.length > 0 && (
            <div className="mt-12 flex justify-center border-t-hairline pt-6">
              <MetaList meta={meta} row />
            </div>
          )}
        </div>
      </section>
    );
  }

  if (variant === "minimal-dossier") {
    return (
      <section className={pad} style={surfaceStyle(block.style?.background)}>
        <div className="mx-auto w-full max-w-7xl px-5 md:px-8">
          <div className="flex items-center justify-between border-b-hairline pb-3">
            <span className="meta-mono text-ink/60">{p.eyebrow ?? "Dossier"}</span>
            <Live props={p} />
          </div>
          <div className="grid gap-8 py-8 md:grid-cols-12 md:items-end">
            <div className="md:col-span-8">
              <MaskedHeading
                as="h1"
                lines={p.heading}
                className="font-serif text-4xl font-normal leading-tight text-primary md:text-5xl"
              />
              {p.subheading && (
                <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink/75">{p.subheading}</p>
              )}
            </div>
            <div className="md:col-span-4 md:justify-self-end">
              <Cta props={p} />
            </div>
          </div>
          {meta.length > 0 && (
            <div className="border-y-hairline py-5">
              <MetaList meta={meta} row />
            </div>
          )}
        </div>
      </section>
    );
  }

  // asymmetric-broadsheet (default)
  return (
    <section className={pad} style={surfaceStyle(block.style?.background)}>
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-5 md:grid-cols-12 md:gap-12 md:px-8">
        <div className="md:col-span-8">
          {p.eyebrow && <p className="meta-mono mb-5 text-ink/60">{p.eyebrow}</p>}
          <MaskedHeading
            as="h1"
            lines={p.heading}
            className="font-serif text-5xl font-normal leading-[1.02] text-primary md:text-7xl"
          />
          <div className="mt-8">
            <Rule />
          </div>
          {p.subheading && (
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-ink/80">{p.subheading}</p>
          )}
          <div className="mt-8 flex flex-wrap items-center gap-6">
            <Cta props={p} />
            <Live props={p} />
          </div>
        </div>
        {(image || meta.length > 0) && (
          <aside className="space-y-6 md:col-span-4 md:border-l-hairline md:pl-8">
            {image && (
              <div className="surface-card relative aspect-[4/5] w-full overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element -- editor-supplied remote URL */}
                <img src={image} alt="" className="h-full w-full object-cover" />
              </div>
            )}
            <MetaList meta={meta} />
          </aside>
        )}
      </div>
    </section>
  );
}
