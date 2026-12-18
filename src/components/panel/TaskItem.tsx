import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import {
  AlertTriangle,
  CircleCheck,
  Clock,
  LoaderCircle,
  Pencil,
  Save,
  Trash,
  X,
} from "lucide-react";
import {
  getErrorMessage,
  TasksApiError,
  type Priority,
  type Task,
  type TaskUpdateInput,
} from "../../lib/tasksApi";
import { cn, formatShortDate } from "../../lib/utils";
import { Badge, type BadgeTone } from "../ui/Badge";
import { Button, buttonClasses } from "../ui/Button";

type ItemMode = "view" | "edit" | "confirm";

const PRIORITY_TONE: Record<Priority, BadgeTone> = {
  alta: "warm",
  media: "sky",
  baja: "neutral",
};

const PRIORITY_LABEL: Record<Priority, string> = {
  alta: "Prioridad alta",
  media: "Prioridad media",
  baja: "Prioridad baja",
};

const TITLE_MAX = 120;
const NOTES_MAX = 500;

interface FieldErrors {
  title?: string;
  notes?: string;
  priority?: string;
}

export interface TaskItemProps {
  task: Task;
  pending: boolean;
  onToggle: (id: string) => Promise<boolean>;
  onUpdate: (id: string, patch: TaskUpdateInput) => Promise<Task>;
  onDelete: (id: string) => Promise<boolean>;
}

/** Tarjeta de tarea: completar, editar en línea y eliminar con confirmación accesible. */
export function TaskItem({ task, pending, onToggle, onUpdate, onDelete }: TaskItemProps) {
  const [mode, setMode] = useState<ItemMode>("view");
  const confirmRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (mode === "confirm") confirmRef.current?.focus();
  }, [mode]);

  async function handleSave(patch: TaskUpdateInput) {
    await onUpdate(task.id, patch);
    setMode("view");
  }

  async function handleDelete() {
    const ok = await onDelete(task.id);
    if (!ok) setMode("view");
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape" && mode !== "view") {
      setMode("view");
    }
  }

  return (
    <article
      onKeyDown={handleKeyDown}
      aria-busy={pending || undefined}
      className={cn(
        "rounded-2xl border bg-panel/70 p-4 transition-colors sm:p-5",
        mode === "confirm"
          ? "border-danger/35"
          : "border-line hover:border-accent/30 focus-within:border-accent/30",
        pending && "opacity-80",
      )}
    >
      {mode === "edit" ? (
        <EditTaskForm
          task={task}
          pending={pending}
          onSave={handleSave}
          onCancel={() => setMode("view")}
        />
      ) : (
        <div className="flex items-start gap-2 sm:gap-3">
          <label className="-mt-1 -ml-1.5 flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-xl transition-colors hover:bg-panel-2">
            <input
              type="checkbox"
              checked={task.completed}
              disabled={pending}
              onChange={() => {
                void onToggle(task.id);
              }}
              aria-label={
                task.completed
                  ? `Marcar como pendiente: ${task.title}`
                  : `Completar tarea: ${task.title}`
              }
              className="size-5 cursor-pointer rounded accent-[#2dd4bf] disabled:cursor-not-allowed"
            />
          </label>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
              <h3
                className={cn(
                  "min-w-0 font-medium leading-snug break-words",
                  task.completed
                    ? "text-muted line-through decoration-line-strong"
                    : "text-fg",
                )}
              >
                {task.title}
              </h3>
              <Badge tone={PRIORITY_TONE[task.priority]} size="sm" className="shrink-0">
                {PRIORITY_LABEL[task.priority]}
              </Badge>
            </div>

            {task.notes && (
              <p
                className={cn(
                  "mt-1.5 text-sm leading-relaxed break-words whitespace-pre-line",
                  task.completed ? "text-subtle" : "text-muted",
                )}
              >
                {task.notes}
              </p>
            )}

            <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-subtle">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="size-3.5 shrink-0" aria-hidden="true" />
                Creada el {formatShortDate(task.createdAt)}
              </span>
              {task.completed && (
                <span className="inline-flex items-center gap-1.5 text-accent">
                  <CircleCheck className="size-3.5 shrink-0" aria-hidden="true" />
                  Completada
                </span>
              )}
            </p>

            {mode === "confirm" ? (
              <div
                role="group"
                aria-label={`Confirmar eliminación de la tarea: ${task.title}`}
                className="mt-3.5 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-danger/30 bg-danger/[0.07] p-3"
              >
                <p className="text-sm font-medium text-fg">¿Eliminar esta tarea?</p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    ref={confirmRef}
                    type="button"
                    onClick={() => {
                      void handleDelete();
                    }}
                    disabled={pending}
                    className={buttonClasses({ variant: "danger", size: "sm" })}
                  >
                    {pending ? (
                      <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Trash className="size-4" aria-hidden="true" />
                    )}
                    Sí, eliminar
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode("view")}
                    disabled={pending}
                    className={buttonClasses({
                      variant: "ghost",
                      size: "sm",
                      className: "border border-line",
                    })}
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-3.5 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMode("edit")}
                  disabled={pending}
                  aria-label={`Editar tarea: ${task.title}`}
                  className={buttonClasses({
                    variant: "ghost",
                    size: "sm",
                    className: "border border-line",
                  })}
                >
                  <Pencil className="size-3.5" aria-hidden="true" />
                  Editar
                </button>
                <button
                  type="button"
                  onClick={() => setMode("confirm")}
                  disabled={pending}
                  aria-label={`Eliminar tarea: ${task.title}`}
                  className={buttonClasses({
                    variant: "ghost",
                    size: "sm",
                    className:
                      "border border-line hover:border-danger/40 hover:bg-danger/10 hover:text-danger",
                  })}
                >
                  <Trash className="size-3.5" aria-hidden="true" />
                  Eliminar
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </article>
  );
}

function EditTaskForm({
  task,
  pending,
  onSave,
  onCancel,
}: {
  task: Task;
  pending: boolean;
  onSave: (patch: TaskUpdateInput) => Promise<void>;
  onCancel: () => void;
}) {
  const baseId = useId();
  const titleId = `${baseId}-title`;
  const notesId = `${baseId}-notes`;
  const priorityId = `${baseId}-priority`;
  const titleErrorId = `${baseId}-title-error`;
  const notesErrorId = `${baseId}-notes-error`;
  const priorityErrorId = `${baseId}-priority-error`;
  const titleRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState(task.title);
  const [notes, setNotes] = useState(task.notes);
  const [priority, setPriority] = useState<Priority>(task.priority);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    titleRef.current?.focus();
    titleRef.current?.select();
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || pending) return;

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

    setSaving(true);
    try {
      await onSave({ title: cleanTitle, notes: cleanNotes, priority });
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
      setSaving(false);
    }
  }

  const busy = saving || pending;

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-label={`Editar tarea: ${task.title}`}
      className="space-y-3.5"
    >
      <p className="flex items-center gap-2 font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-accent">
        <Pencil className="size-3.5" aria-hidden="true" />
        Editando tarea
      </p>

      <div>
        <label htmlFor={titleId} className="text-xs font-medium text-muted">
          Editar título
        </label>
        <input
          ref={titleRef}
          id={titleId}
          type="text"
          value={title}
          maxLength={TITLE_MAX}
          autoComplete="off"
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
        <label htmlFor={notesId} className="text-xs font-medium text-muted">
          Editar notas
        </label>
        <textarea
          id={notesId}
          rows={2}
          value={notes}
          maxLength={NOTES_MAX}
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

      <div>
        <label htmlFor={priorityId} className="text-xs font-medium text-muted">
          Editar prioridad
        </label>
        <select
          id={priorityId}
          value={priority}
          onChange={(event) => setPriority(event.target.value as Priority)}
          aria-invalid={errors.priority ? true : undefined}
          aria-describedby={errors.priority ? priorityErrorId : undefined}
          className="field mt-1.5"
        >
          <option value="alta">Alta</option>
          <option value="media">Media</option>
          <option value="baja">Baja</option>
        </select>
        {errors.priority && (
          <p id={priorityErrorId} role="alert" className="mt-1.5 text-xs font-medium text-danger">
            {errors.priority}
          </p>
        )}
      </div>

      {formError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-danger/35 bg-danger/10 p-3 text-sm leading-relaxed text-fg"
        >
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden="true" />
          <p>{formError}</p>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 pt-1">
        <Button type="submit" size="sm" disabled={busy}>
          {busy ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="size-4" aria-hidden="true" />
          )}
          {busy ? "Guardando…" : "Guardar cambios"}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="border border-line"
          onClick={onCancel}
          disabled={busy}
        >
          <X className="size-4" aria-hidden="true" />
          Cancelar
        </Button>
      </div>
    </form>
  );
}
