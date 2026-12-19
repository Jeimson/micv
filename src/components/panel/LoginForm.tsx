import { useId, useRef, useState, type FormEvent } from "react";
import {
  AlertTriangle,
  Info,
  LoaderCircle,
  LockKeyhole,
  LogIn,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { getAuthErrorMessage, signIn, type Session } from "../../lib/authApi";
import { cn } from "../../lib/utils";
import { Button } from "../ui/Button";
import { PanelShell } from "./PanelShell";

export interface LoginFormProps {
  /** Aviso informativo (p. ej., sesión caducada). */
  notice?: string | null;
  /** Se invoca tras verificar la sesión con el servidor. */
  onAuthenticated?: (session: Session) => void | Promise<void>;
  className?: string;
}

interface InvalidFields {
  username?: boolean;
  password?: boolean;
}

/**
 * Formulario de acceso al panel (Auth.js credentials).
 * - Campos etiquetados «Usuario» y «Contraseña» (`type="password"`).
 * - La contraseña solo vive en memoria mientras se envía; nunca se guarda ni se registra.
 * - Errores en `role="alert"` y estado de carga accesible.
 */
export function LoginForm({ notice, onAuthenticated, className }: LoginFormProps) {
  const baseId = useId();
  const headingId = `${baseId}-heading`;
  const usernameId = `${baseId}-username`;
  const passwordId = `${baseId}-password`;
  const errorId = `${baseId}-error`;
  const usernameRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [invalid, setInvalid] = useState<InvalidFields>({});
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const cleanUsername = username.trim();
    const nextInvalid: InvalidFields = {};
    let validationMessage: string | null = null;

    if (cleanUsername.length === 0) {
      nextInvalid.username = true;
      validationMessage = "Introduce tu usuario.";
    } else if (password.length === 0) {
      nextInvalid.password = true;
      validationMessage = "Introduce tu contraseña.";
    }

    if (validationMessage) {
      setInvalid(nextInvalid);
      setError(validationMessage);
      if (nextInvalid.username) usernameRef.current?.focus();
      else passwordRef.current?.focus();
      return;
    }

    setInvalid({});
    setError(null);
    setSubmitting(true);
    try {
      const session = await signIn(cleanUsername, password);
      setPassword("");
      await onAuthenticated?.(session);
    } catch (err) {
      setError(getAuthErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-3xl border border-line bg-panel/80 p-6 shadow-[0_30px_80px_-40px_rgba(0,0,0,0.85)] sm:p-8",
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent/70 to-transparent"
      />

      <div className="flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl border border-accent/25 bg-accent/10 text-accent">
          <LockKeyhole className="size-5" aria-hidden="true" />
        </span>
        <div>
          <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.22em] text-accent">
            Credenciales
          </p>
          <h2
            id={headingId}
            className="mt-1 font-display text-2xl font-semibold tracking-tight text-fg"
          >
            Iniciar sesión
          </h2>
        </div>
      </div>

      {notice && (
        <p
          role="status"
          className="mt-5 flex items-start gap-2.5 rounded-xl border border-warm/30 bg-warm/[0.08] p-4 text-sm leading-relaxed text-fg"
        >
          <Info className="mt-0.5 size-4 shrink-0 text-warm" aria-hidden="true" />
          <span>{notice}</span>
        </p>
      )}

      <form
        onSubmit={handleSubmit}
        noValidate
        aria-labelledby={headingId}
        className="mt-6 space-y-5"
      >
        <div>
          <label htmlFor={usernameId} className="text-sm font-medium text-fg">
            Usuario
          </label>
          <div className="relative mt-1.5">
            <UserRound
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-subtle"
              aria-hidden="true"
            />
            <input
              ref={usernameRef}
              id={usernameId}
              name="username"
              type="text"
              value={username}
              onChange={(event) => {
                setUsername(event.target.value);
                if (invalid.username) setInvalid((prev) => ({ ...prev, username: undefined }));
                if (error) setError(null);
              }}
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              required
              disabled={submitting}
              aria-invalid={invalid.username ? true : undefined}
              aria-describedby={invalid.username ? errorId : undefined}
              className="field pl-10"
            />
          </div>
        </div>

        <div>
          <label htmlFor={passwordId} className="text-sm font-medium text-fg">
            Contraseña
          </label>
          <div className="relative mt-1.5">
            <LockKeyhole
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-subtle"
              aria-hidden="true"
            />
            <input
              ref={passwordRef}
              id={passwordId}
              name="password"
              type="password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                if (invalid.password) setInvalid((prev) => ({ ...prev, password: undefined }));
                if (error) setError(null);
              }}
              autoComplete="current-password"
              required
              disabled={submitting}
              aria-invalid={invalid.password ? true : undefined}
              aria-describedby={invalid.password ? errorId : undefined}
              className="field pl-10"
            />
          </div>
        </div>

        {error && (
          <div
            id={errorId}
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-danger/35 bg-danger/10 p-3.5 text-sm leading-relaxed text-fg"
          >
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden="true" />
            <p className="min-w-0 flex-1">{error}</p>
          </div>
        )}

        <div>
          <Button type="submit" size="lg" disabled={submitting} className="w-full">
            {submitting ? (
              <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <LogIn className="size-4" aria-hidden="true" />
            )}
            Iniciar sesión
          </Button>
          <p role="status" aria-live="polite" className="mt-2 min-h-4 text-center text-xs text-subtle">
            {submitting ? "Verificando credenciales…" : ""}
          </p>
        </div>
      </form>

      <p className="mt-4 flex items-start gap-2 border-t border-line pt-5 text-xs leading-relaxed text-subtle">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden="true" />
        <span>
          La sesión se gestiona con cookies del servidor. La contraseña no se guarda en el
          navegador.
        </span>
      </p>
    </div>
  );
}

export interface LoginViewProps {
  notice?: string | null;
  onAuthenticated?: (session: Session) => void | Promise<void>;
}

/** Pantalla de acceso al panel (`#/panel` sin sesión). */
export function LoginView({ notice, onAuthenticated }: LoginViewProps) {
  return (
    <PanelShell>
      <div className="mx-auto flex w-full max-w-xl flex-col">
        <header className="text-center">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.24em] text-accent">
            Panel privado
          </p>
          <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight text-fg text-balance sm:text-4xl">
            Panel de postulaciones
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted sm:text-base">
            Inicia sesión para gestionar tus postulaciones, revisar tu coincidencia ATS y preparar
            tus entrevistas.
          </p>
        </header>

        <LoginForm className="mt-8" notice={notice} onAuthenticated={onAuthenticated} />
      </div>
    </PanelShell>
  );
}
