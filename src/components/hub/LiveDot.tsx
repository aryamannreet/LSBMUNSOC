/** Pulsing leaf-green status dot. Pulse is disabled under reduced motion. */
export function LiveDot({ label, tone = "light" }: { label: string; tone?: "light" | "dark" }) {
  return (
    <span
      className={`meta-mono inline-flex items-center gap-2 ${
        tone === "dark" ? "text-[#D7F0BC]" : "text-ink"
      }`}
    >
      <span className="relative flex h-2 w-2" aria-hidden="true">
        <span
          className={`absolute inline-flex h-full w-full rounded-full opacity-60 motion-safe:animate-ping ${
            tone === "dark" ? "bg-[#88C64B]" : "bg-accent"
          }`}
        />
        <span
          className={`relative inline-flex h-2 w-2 rounded-full ${
            tone === "dark" ? "bg-[#88C64B]" : "bg-accent"
          }`}
        />
      </span>
      {label}
    </span>
  );
}
