import { AlertTriangle, Check, Copy } from "lucide-react";
import { useCopyToClipboard } from "../../hooks/useCopyToClipboard";
import { buttonClasses, type ButtonSize, type ButtonVariant } from "./Button";

export interface CopyButtonProps {
  text: string;
  label?: string;
  copiedLabel?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  /** Nombre accesible opcional cuando hay varios botones "Copiar" en la página. */
  ariaLabel?: string;
}

/** Botón de copiado con feedback visual y anuncio accesible ("Copiado"). */
export function CopyButton({
  text,
  label = "Copiar",
  copiedLabel = "Copiado",
  variant = "secondary",
  size = "sm",
  className,
  ariaLabel,
}: CopyButtonProps) {
  const { status, copy } = useCopyToClipboard();

  const currentLabel =
    status === "copied" ? copiedLabel : status === "error" ? "Error al copiar" : label;

  return (
    <button
      type="button"
      className={buttonClasses({ variant, size, className })}
      aria-label={ariaLabel}
      onClick={() => {
        void copy(text);
      }}
    >
      {status === "copied" ? (
        <Check className="size-4 text-accent" aria-hidden="true" />
      ) : status === "error" ? (
        <AlertTriangle className="size-4 text-danger" aria-hidden="true" />
      ) : (
        <Copy className="size-4" aria-hidden="true" />
      )}
      <span aria-live="polite">{currentLabel}</span>
    </button>
  );
}
