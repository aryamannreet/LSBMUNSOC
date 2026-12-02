/** Pulsing leaf-green status dot. Pulse is disabled under reduced motion. */
export function LiveDot({ label }: { label: string }) {
  return (
    <span className="meta-mono inline-flex items-center gap-2 text-ink">
      <span className="relative flex h-2 w-2" aria-hidden="true">
        <span className="absolute inline-flex h-full w-full rounded-full bg-accent opacity-60 motion-safe:animate-ping" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
      </span>
      {label}
    </span>
  );
}
