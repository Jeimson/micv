import type { ReactNode } from "react";
import { cn } from "../../lib/utils";

export interface ChipProps {
  children: ReactNode;
  tone?: "default" | "accent";
  className?: string;
}

/** Chip compacto para tecnologías, palabras clave y stack. */
export function Chip({ children, tone = "default", className }: ChipProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium leading-none",
        tone === "accent"
          ? "border-accent/25 bg-accent/10 text-accent"
          : "border-line bg-panel-2/60 text-muted",
        className,
      )}
    >
      {children}
    </span>
  );
}
