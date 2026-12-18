import { Terminal } from "lucide-react";
import { profile } from "../../data/cv";

/** Tarjeta tipo terminal con el pitch del perfil en formato JSON legible. */
export function TerminalCard({ className = "" }: { className?: string }) {
  return (
    <figure
      className={`overflow-hidden rounded-2xl border border-line-strong bg-[#070b13] shadow-[0_30px_80px_-30px_rgba(0,0,0,0.9),0_0_0_1px_rgba(45,212,191,0.05)] ${className}`}
    >
      <figcaption className="flex items-center justify-between gap-3 border-b border-line bg-panel/80 px-4 py-2.5">
        <span className="flex items-center gap-1.5" aria-hidden="true">
          <span className="size-2.5 rounded-full bg-rose-400/80" />
          <span className="size-2.5 rounded-full bg-warm/80" />
          <span className="size-2.5 rounded-full bg-accent/80" />
        </span>
        <span className="flex items-center gap-1.5 font-mono text-[11px] text-subtle">
          <Terminal className="size-3.5" aria-hidden="true" />
          perfil.json
        </span>
        <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-accent/80">
          JSON
        </span>
      </figcaption>

      <pre className="overflow-x-auto px-4 py-4 font-mono text-[11.5px] leading-[1.8] text-muted sm:px-5 sm:text-xs">
        <code className="block">
          <span className="block text-subtle">{"{"}</span>
          {profile.terminal.map((item, index) => (
            <span key={item.key} className="block whitespace-pre-wrap break-words pl-3">
              <span className="text-accent-2">&quot;{item.key}&quot;</span>
              <span className="text-subtle">: </span>
              <span className="text-fg">&quot;{item.value}&quot;</span>
              {index < profile.terminal.length - 1 ? <span className="text-subtle">,</span> : null}
            </span>
          ))}
          <span className="block text-subtle">
            {"}"}
            <span className="terminal-cursor" aria-hidden="true" />
          </span>
        </code>
      </pre>
    </figure>
  );
}
