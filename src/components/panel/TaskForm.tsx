import { useId, useRef, useState, type FormEvent } from "react";
import { AlertTriangle, CirclePlus, LoaderCircle, Plus } from "lucide-react";
import {
  getErrorMessage,
  TasksApiError,
  type Priority,
  type TaskCreateInput,
} from "../../lib/tasksApi";
import { cn } from "../../lib/utils";
import { Button } from "../ui/Button";

interface FieldErrors {
  title?: string;
  notes?: string;
  priority?: string;
}

const TITLE_MAX = 120;
const NOTES_MAX = 500;

const PRIORITY_OPTIONS: Array<{ value: Priority; label: string; dot: string; active: string }> = [
  {
    value: "alta",
    label: "Alta",
    dot: "bg-warm",
    active: "border-warm/60 bg-warm/15 text-warm",
  },
  {
    value: "media",
    label: "Media",
    dot: "bg-accent-2",
    active: "border-accent-2/60 bg-accent-2/15 text-accent-2",
  },
  {
    value: "baja",
    label: "Baja",
    dot: "bg-subtle",
    active: "border-line-strong bg-panel-2 text-fg",
  },
];

export interface TaskFormProps {
  onCreate: (input: TaskCreateInput) => Promise<void>;
  creating: boolean;
}

/** Formulario de creación de tareas con validación en cliente y errores del servidor. */
export function TaskForm({ onCreate, creating }: TaskFormProps) {
  const baseId = useId();
  const titleId = `${baseId}-title`;
  const notesId = `${baseId}-notes`;
  const titleErrorId = `${baseId}-title-error`;
  const notesErrorId = `${baseId}-notes-error`;
  const priorityErrorId = `${baseId}-priority-error`;
  const titleRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [priority, setPriority] = useState<Priority>("media");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (creating) return;

    const cleanTitle = title.trim();
    const cleanNotes = notes.trim();
    const nextErrors: FieldErrors = {};

    if (cleanTitle.length === 0) {
      nextErrors.title = "El título es obligatorio.";
    } else if (cleanTitle.length > TITLE_MAX) {
      nextErrors.title = `El título no puede superar los ${TITLE_MAX} caracteres.`;
    }
    if (cleanNotes.length > NOTES_MAX) {
      nextErrors.notes = `Las notas no pueden superar los ${NOTES_MAX} caracteres.`;
    }

    setErrors(nextErrors);
    setFormError(null);

    if (Object.keys(nextErrors).length > 0) {
      if (nextErrors.title) titleRef.current?.focus();
      return;
    }

    try {
      await onCreate({ title: cleanTitle, notes: cleanNotes, priority });
      setTitle("");
      setNotes("");
      setPriority("media");
      setErrors({});
      setFormError(null);
      titleRef.current?.focus();
    } catch (error) {
      if (error instanceof TasksApiError && error.details) {
        const mapped: FieldErrors = {};
        if (error.details.title) mapped.title = error.details.title;
        if (error.details.notes) mapped.notes = error.details.notes;
        if (error.details.priority) mapped.priority = error.details.priority;
        setErrors(mapped);
        if (Object.keys(mapped).length === 0) setFormError(error.message);
      } else {
        setFormError(getErrorMessage(error));
      }
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-labelledby={`${baseId}-heading`}
      className="rounded-2xl border border-line bg-panel/70 p-5 sm:p-6"
    >
      <div className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-accent/25 bg-accent/10 text-accent">
          <CirclePlus className="size-5" aria-hidden="true" />
        </span>
        <div>
          <h2
            id={`${baseId}-heading`}
            className="font-display text-lg font-semibold tracking-tight text-fg"
          >
            Nueva tarea
          </h2>
          <p className="text-xs text-subtle">Se guarda en el servidor al instante.</p>
        </div>
      </div>

      <div className="mt-5 space-y-4">
        <div>
          <div className="flex items-baseline justify-between gap-2">
            <label htmlFor={titleId} className="text-sm font-medium text-fg">
              Título
            </label>
            <span
              aria-hidden="true"
              className={cn(
                "font-mono text-[11px] tabular-nums",
                title.length > TITLE_MAX - 20 ? "text-warm" : "text-subtle",
              )}
            >
              {title.length}/{TITLE_MAX}
            </span>
          </div>
          <input
            ref={titleRef}
            id={titleId}
            name="title"
            type="text"
            value={title}
            maxLength={TITLE_MAX}
            autoComplete="off"
            placeholder="Ej.: Enviar postulación a puesto Full Stack"
            onChange={(event) => {
              setTitle(event.target.value);
              if (errors.title) setErrors((prev) => ({ ...prev, title: undefined }));
            }}
            aria-invalid={errors.title ? true : undefined}
            aria-describedby={errors.title ? titleErrorId : undefined}
            className="field mt-1.5"
          />
          {errors.title && (
            <p id={titleErrorId} role="alert" className="mt-1.5 text-xs font-medium text-danger">
              {errors.title}
            </p>
          )}
        </div>

        <div>
          <div className="flex items-baseline justify-between gap-2">
            <label htmlFor={notesId} className="text-sm font-medium text-fg">
              Notas (opcional)
            </label>
            <span
              aria-hidden="true"
              className={cn(
                "font-mono text-[11px] tabular-nums",
                notes.length > NOTES_MAX - 50 ? "text-warm" : "text-subtle",
              )}
            >
              {notes.length}/{NOTES_MAX}
            </span>
          </div>
          <textarea
            id={notesId}
            name="notes"
            rows={3}
            value={notes}
            maxLength={NOTES_MAX}
            placeholder="Contexto, enlaces o próximos pasos"
            onChange={(event) => {
              setNotes(event.target.value);
              if (errors.notes) setErrors((prev) => ({ ...prev, notes: undefined }));
            }}
            aria-invalid={errors.notes ? true : undefined}
            aria-describedby={errors.notes ? notesErrorId : undefined}
            className="field mt-1.5 resize-y"
          />
          {errors.notes && (
            <p id={notesErrorId} role="alert" className="mt-1.5 text-xs font-medium text-danger">
              {errors.notes}
            </p>
          )}
        </div>

        <fieldset aria-describedby={errors.priority ? priorityErrorId : undefined}>
          <legend className="text-sm font-medium text-fg">Prioridad</legend>
          <div className="mt-1.5 grid grid-cols-3 gap-2">
            {PRIORITY_OPTIONS.map((option) => {
              const checked = priority === option.value;
              return (
                <label key={option.value} className="cursor-pointer">
                  <input
                    type="radio"
                    name="priority"
                    value={option.value}
                    checked={checked}
                    onChange={() => setPriority(option.value)}
                    className="peer sr-only"
                  />
                  <span
                    className={cn(
                      "flex min-h-11 items-center justify-center gap-2 rounded-xl border text-sm font-medium transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-accent peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-panel",
                      checked
                        ? option.active
                        : "border-line bg-bg/50 text-muted hover:border-line-strong hover:text-fg",
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn("size-1.5 rounded-full", option.dot)}
                    />
                    {option.label}
                  </span>
                </label>
              );
            })}
          </div>
          {errors.priority && (
            <p id={priorityErrorId} role="alert" className="mt-1.5 text-xs font-medium text-danger">
              {errors.priority}
            </p>
          )}
        </fieldset>
      </div>

      {formError && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-xl border border-danger/35 bg-danger/10 p-3.5 text-sm leading-relaxed text-fg"
        >
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden="true" />
          <p>{formError}</p>
        </div>
      )}

      <Button type="submit" size="md" disabled={creating} className="mt-5 w-full">
        {creating ? (
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
        ) : (
          <Plus className="size-4" aria-hidden="true" />
        )}
        {creating ? "Guardando…" : "Agregar tarea"}
      </Button>
    </form>
  );
}
