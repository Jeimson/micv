import { cn } from "../../lib/utils";

/** Monograma "JL" con degradado teal→cyan; decorativo (siempre acompañado de texto). */
export function Logo({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative flex size-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-accent to-accent-2 font-display text-sm font-bold tracking-tight text-ink shadow-[0_8px_24px_-8px_rgba(45,212,191,0.65)]",
        className,
      )}
    >
      JL
      <span className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-white/25 ring-inset" />
    </span>
  );
}
