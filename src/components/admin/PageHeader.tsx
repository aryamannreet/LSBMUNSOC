import type { ReactNode } from "react";

/** Shared admin page heading: mono eyebrow, serif title, 2px leaf rule. */
export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="meta-mono text-ink/55">{eyebrow}</p>
          <h1 className="mt-2 font-serif text-3xl font-normal uppercase leading-[1.02] tracking-[-0.02em] text-ink md:text-4xl">{title}</h1>
          {description && <p className="mt-2 max-w-2xl text-sm text-ink/70">{description}</p>}
        </div>
        {actions}
      </div>
      <div className="accent-rule mt-5 w-16" />
    </header>
  );
}
