import type { ReactNode } from "react";
import { cn } from "../../lib/utils";

export type BadgeTone = "accent" | "sky" | "warm" | "neutral" | "danger" | "solid";
export type BadgeSize = "sm" | "md";

const TONES: Record<BadgeTone, string> = {
  accent: "border-accent/30 bg-accent/10 text-accent",
  sky: "border-accent-2/30 bg-accent-2/10 text-accent-2",
  warm: "border-warm/30 bg-warm/10 text-warm",
  neutral: "border-line-strong bg-panel-2/70 text-muted",
  danger: "border-danger/35 bg-danger/10 text-danger",
  solid: "border-transparent bg-gradient-to-r from-accent to-accent-2 text-ink",
};

const SIZES: Record<BadgeSize, string> = {
  sm: "px-2 py-0.5 text-[10.5px] tracking-[0.08em]",
  md: "px-2.5 py-1 text-[11px] tracking-[0.08em]",
};

export interface BadgeProps {
  children: ReactNode;
  tone?: BadgeTone;
  size?: BadgeSize;
  dot?: boolean;
  pulse?: boolean;
  className?: string;
}

/** Etiqueta corta tipo pill, en mono uppercase para badges de estado/categoría. */
export function Badge({ children, tone = "neutral", size = "md", dot = false, pulse = false, className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border font-mono font-medium uppercase leading-none whitespace-nowrap",
        TONES[tone],
        SIZES[size],
        className,
      )}
    >
      {dot && (
        <span
          aria-hidden="true"
          className={cn("size-1.5 shrink-0 rounded-full bg-current", pulse && "animate-pulse")}
        />
      )}
      {children}
    </span>
  );
}
