import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { prefersReducedMotion } from "../../lib/utils";

type RevealState = "idle" | "pending" | "visible";

export interface RevealProps {
  children: ReactNode;
  className?: string;
  /** Retardo en ms para escalonar tarjetas. */
  delay?: number;
}

/**
 * Revela su contenido con un fade+slide cuando entra al viewport.
 * - Sin JS o sin IntersectionObserver: el contenido queda visible (estado `idle`).
 * - Con `prefers-reduced-motion`: no se oculta nunca.
 * - En impresión: el CSS `@media print` fuerza `opacity: 1`.
 */
export function Reveal({ children, className, delay = 0 }: RevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [state, setState] = useState<RevealState>("idle");

  useLayoutEffect(() => {
    if (state !== "idle") return;
    if (ref.current === null) return;
    if (typeof IntersectionObserver === "undefined") return;
    if (prefersReducedMotion()) return;
    setState("pending");
  }, [state]);

  useEffect(() => {
    if (state !== "pending") return;
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setState("visible");
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setState("visible");
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -6% 0px" },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [state]);

  const style =
    delay > 0 ? ({ "--reveal-delay": `${delay}ms` } as CSSProperties) : undefined;

  return (
    <div
      ref={ref}
      className={className}
      data-reveal={state === "idle" ? undefined : state}
      style={style}
    >
      {children}
    </div>
  );
}
