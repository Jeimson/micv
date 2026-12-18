import type { ButtonHTMLAttributes } from "react";
import { cn } from "../../lib/utils";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg" | "icon";

const BASE =
  "inline-flex items-center justify-center gap-2 rounded-xl font-semibold tracking-tight transition-all duration-200 select-none disabled:opacity-55 disabled:shadow-none disabled:active:scale-100 disabled:hover:brightness-100";

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "bg-gradient-to-r from-accent to-accent-2 text-ink shadow-[0_10px_30px_-12px_rgba(45,212,191,0.65)] hover:brightness-110 hover:shadow-[0_14px_38px_-12px_rgba(56,189,248,0.7)] active:scale-[0.98]",
  secondary:
    "border border-line-strong bg-panel-2/70 text-fg hover:border-accent/50 hover:bg-panel-2 active:scale-[0.98]",
  ghost: "border border-transparent text-muted hover:bg-panel-2/70 hover:text-fg",
  danger:
    "border border-danger/40 bg-danger/10 text-danger hover:bg-danger/20 active:scale-[0.98]",
};

const SIZES: Record<ButtonSize, string> = {
  sm: "min-h-10 px-3.5 text-[13px]",
  md: "min-h-11 px-4 text-sm",
  lg: "min-h-12 px-5 text-[0.95rem]",
  icon: "size-11 p-0",
};

export interface ButtonStyleOptions {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}

/** Clases de botón reutilizables también en enlaces `<a>`. */
export function buttonClasses({ variant = "primary", size = "md", className }: ButtonStyleOptions = {}): string {
  return cn(BASE, VARIANTS[variant], SIZES[size], className);
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, ButtonStyleOptions {}

export function Button({ variant = "primary", size = "md", className, type = "button", ...props }: ButtonProps) {
  return <button type={type} className={buttonClasses({ variant, size, className })} {...props} />;
}
