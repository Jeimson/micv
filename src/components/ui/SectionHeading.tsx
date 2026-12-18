import { cn } from "../../lib/utils";

export interface SectionHeadingProps {
  number?: string;
  eyebrow: string;
  title: string;
  lead?: string;
  titleId?: string;
  className?: string;
}

/** Cabecera editorial de sección: número + eyebrow mono + titular con balance. */
export function SectionHeading({ number, eyebrow, title, lead, titleId, className }: SectionHeadingProps) {
  return (
    <div className={cn("max-w-3xl", className)}>
      <p className="flex items-center gap-3 font-mono text-[11px] font-medium uppercase tracking-[0.24em] text-accent">
        {number && <span className="tabular-nums text-accent/80">{number}</span>}
        <span aria-hidden="true" className="h-px w-8 bg-gradient-to-r from-accent to-transparent" />
        <span>{eyebrow}</span>
      </p>
      {/* El nombre accesible incluye el eyebrow para que la navegación por
          encabezados anuncie de qué sección se trata ("Experiencia profesional: …"). */}
      <h2
        id={titleId}
        aria-label={`${eyebrow}: ${title}`}
        className="mt-4 font-display text-3xl font-semibold leading-[1.12] tracking-tight text-fg text-balance sm:text-4xl lg:text-[2.6rem]"
      >
        {title}
      </h2>
      {lead && <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted sm:text-[1.05rem]">{lead}</p>}
    </div>
  );
}
