import Link from "next/link";
import type { ReactNode } from "react";

export function ApplyShell({
  eyebrow,
  title,
  intro,
  children,
}: {
  eyebrow: string;
  title: string;
  intro: string;
  children: ReactNode;
}) {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-12 md:py-20">
      <p className="meta-mono text-ink/60">{eyebrow}</p>
      <h1 className="mt-3 font-serif text-4xl font-normal text-primary md:text-5xl">{title}</h1>
      <div className="accent-rule my-6 w-16" />
      <p className="mb-10 max-w-xl text-sm leading-relaxed text-ink/75">{intro}</p>
      {children}
    </main>
  );
}

export function ClosedBanner({
  title,
  message,
  backHref,
}: {
  title: string;
  message: string;
  backHref: string;
}) {
  return (
    <div role="status" className="surface-card p-8 md:p-10">
      <p className="meta-mono text-ink/60">Closed</p>
      <h2 className="mt-2 font-serif text-2xl font-normal text-primary">{title}</h2>
      <p className="mt-2 text-sm text-ink/75">{message}</p>
      <Link
        href={backHref}
        className="mt-6 inline-block text-sm font-medium text-primary underline-offset-4 hover:underline hover:decoration-accent"
      >
        Back to the event
      </Link>
    </div>
  );
}
