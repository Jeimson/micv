import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Inbox,
  LoaderCircle,
  LogOut,
  RefreshCw,
  UserRound,
  X,
} from "lucide-react";
import { useTasks, type TaskFilter } from "../../hooks/useTasks";
import {
  getAuthErrorMessage,
  getSessionDisplayName,
  signOut,
  type Session,
} from "../../lib/authApi";
import type { TaskCreateInput } from "../../lib/tasksApi";
import { cn } from "../../lib/utils";
import { InterviewSection } from "../cv/InterviewSection";
import { buttonClasses } from "../ui/Button";
import { Reveal } from "../ui/Reveal";
import { SectionHeading } from "../ui/SectionHeading";
import { AtsMatchSection } from "./AtsMatchSection";
import { PanelShell } from "./PanelShell";
import { TaskForm } from "./TaskForm";
import { TaskItem } from "./TaskItem";

const FILTERS: Array<{ id: TaskFilter; label: string }> = [
  { id: "todas", label: "Todas" },
  { id: "pendientes", label: "Pendientes" },
  { id: "completadas", label: "Completadas" },
];

function LoadingState() {
  return (
    <div role="status" className="rounded-2xl border border-line bg-panel/60 p-6">
      <div className="flex items-center gap-3 text-sm text-muted">
        <LoaderCircle className="size-4 animate-spin text-accent" aria-hidden="true" />
        Cargando tareas…
      </div>
      <div className="mt-5 space-y-3" aria-hidden="true">
        {[0, 1, 2].map((item) => (
          <div
            key={item}
            className="h-20 animate-pulse rounded-xl border border-line bg-panel-2/60"
          />
        ))}
      </div>
    </div>
  );
}

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center rounded-2xl border border-danger/30 bg-danger/[0.06] px-6 py-10 text-center"
    >
      <span className="flex size-12 items-center justify-center rounded-2xl border border-danger/30 bg-danger/10 text-danger">
        <AlertTriangle className="size-6" aria-hidden="true" />
      </span>
      <h3 className="mt-4 font-display text-lg font-semibold tracking-tight text-fg">
        No se pudieron cargar las tareas
      </h3>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">{message}</p>
      <button type="button" onClick={onRetry} className={buttonClasses({ className: "mt-5" })}>
        <RefreshCw className="size-4" aria-hidden="true" />
        Reintentar
      </button>
    </div>
  );
}

function EmptyState({
  filter,
  total,
  onShowAll,
}: {
  filter: TaskFilter;
  total: number;
  onShowAll: () => void;
}) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-line-strong bg-panel/40 px-6 py-12 text-center">
      <span className="flex size-12 items-center justify-center rounded-2xl border border-line bg-panel-2 text-muted">
        <Inbox className="size-6" aria-hidden="true" />
      </span>
      {total === 0 ? (
        <>
          <h3 className="mt-4 font-display text-lg font-semibold tracking-tight text-fg">
            Aún no tienes tareas
          </h3>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
            Crea tu primera tarea con el formulario: por ejemplo, preparar una respuesta de
            entrevista o enviar una postulación.
          </p>
        </>
      ) : (
        <>
          <h3 className="mt-4 font-display text-lg font-semibold tracking-tight text-fg">
            {filter === "pendientes"
              ? "No hay tareas pendientes"
              : "Aún no hay tareas completadas"}
          </h3>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
            {filter === "pendientes"
              ? "Buen trabajo: tienes todo al día. Cambia el filtro para revisar las tareas completadas."
              : "Marca el checkbox de una tarea pendiente para verla aquí."}
          </p>
          <button
            type="button"
            onClick={onShowAll}
            className={buttonClasses({ variant: "secondary", size: "sm", className: "mt-5" })}
          >
            Ver todas las tareas
          </button>
        </>
      )}
    </div>
  );
}

export interface TasksPanelProps {
  session: Session;
  /** Se invoca cuando `/api/tasks` devuelve 401: refresca la sesión y vuelve al login. */
  onSessionExpired: () => void;
  /** Reconsulta la sesión (se usa tras cerrar sesión). */
  refreshSession: () => Promise<Session | null>;
}

/**
 * Panel privado de postulaciones:
 * 01 · Gestión de postulaciones (CRUD contra `/api/tasks`),
 * 02 · Coincidencia ATS y 03 · Preparación de entrevistas.
 */
export function TasksPanel({ session, onSessionExpired, refreshSession }: TasksPanelProps) {
  const {
    tasks,
    loading,
    error,
    actionError,
    creating,
    pendingIds,
    reload,
    createTask,
    updateTask,
    toggleTask,
    deleteTask,
    clearActionError,
  } = useTasks({ onUnauthorized: onSessionExpired });

  const [filter, setFilter] = useState<TaskFilter>("todas");
  const [notice, setNotice] = useState("");
  const [signingOut, setSigningOut] = useState(false);
  const [sessionError, setSessionError] = useState<string | null>(null);

  const displayName = getSessionDisplayName(session);

  const counts = useMemo(() => {
    const pendientes = tasks.filter((task) => !task.completed).length;
    return { todas: tasks.length, pendientes, completadas: tasks.length - pendientes };
  }, [tasks]);

  const visible = useMemo(() => {
    if (filter === "pendientes") return tasks.filter((task) => !task.completed);
    if (filter === "completadas") return tasks.filter((task) => task.completed);
    return tasks;
  }, [tasks, filter]);

  async function handleCreate(input: TaskCreateInput) {
    const created = await createTask(input);
    setNotice(`Tarea creada: ${created.title}`);
  }

  async function handleDelete(id: string): Promise<boolean> {
    const title = tasks.find((task) => task.id === id)?.title;
    const ok = await deleteTask(id);
    if (ok) setNotice(title ? `Tarea eliminada: ${title}` : "Tarea eliminada");
    return ok;
  }

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    setSessionError(null);
    try {
      await signOut();
      await refreshSession();
    } catch (err) {
      setSessionError(getAuthErrorMessage(err));
    } finally {
      setSigningOut(false);
    }
  }

  const headerActions = (
    <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
      <span className="inline-flex min-w-0 items-center gap-1.5 rounded-xl border border-line bg-panel/60 px-2.5 py-1.5 text-xs text-muted">
        <UserRound className="size-3.5 shrink-0 text-accent" aria-hidden="true" />
        <span className="sr-only">Sesión iniciada como </span>
        <span className="max-w-[5.5rem] truncate font-medium text-fg sm:max-w-[11rem]">
          {displayName}
        </span>
      </span>
      <button
        type="button"
        onClick={() => {
          void handleSignOut();
        }}
        disabled={signingOut}
        aria-label="Cerrar sesión"
        className={buttonClasses({
          variant: "ghost",
          size: "sm",
          className: "shrink-0 border border-line px-2.5 sm:px-3.5",
        })}
      >
        {signingOut ? (
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
        ) : (
          <LogOut className="size-4" aria-hidden="true" />
        )}
        <span className="hidden sm:inline">Cerrar sesión</span>
      </button>
    </div>
  );

  return (
    <PanelShell actions={headerActions}>
      {sessionError && (
        <div
          role="alert"
          className="mb-8 flex items-start gap-3 rounded-xl border border-danger/35 bg-danger/10 p-4 text-sm leading-relaxed text-fg"
        >
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden="true" />
          <p className="min-w-0 flex-1">{sessionError}</p>
          <button
            type="button"
            onClick={() => setSessionError(null)}
            aria-label="Cerrar aviso de sesión"
            className="-m-1 rounded-lg p-1.5 text-muted transition-colors hover:text-fg"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="max-w-3xl">
        <p className="font-mono text-[11px] font-medium uppercase tracking-[0.24em] text-accent">
          Panel privado
        </p>
        <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight text-fg text-balance sm:text-4xl">
          Panel de postulaciones
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
          Gestiona tus postulaciones, revisa tu coincidencia ATS y prepara tus entrevistas. Las
          tareas se guardan en el servidor local mediante{" "}
          <code className="rounded-md bg-panel-2 px-1.5 py-0.5 font-mono text-[0.85em] text-accent">
            /api/tasks
          </code>
          .
        </p>
      </div>

      <div className="mt-12 space-y-16 sm:space-y-20">
        {/* 01 · Gestión de postulaciones */}
        <section
          id="postulaciones"
          aria-labelledby="postulaciones-title"
          className="scroll-mt-24"
        >
          <Reveal>
            <SectionHeading
              number="01"
              eyebrow="Postulaciones"
              title="Gestión de postulaciones"
              lead="Crea, prioriza y da seguimiento a cada tarea de tu búsqueda: vacantes, recordatorios y próximos pasos."
              titleId="postulaciones-title"
            />
          </Reveal>

          <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)] lg:gap-8">
            <div className="lg:sticky lg:top-24">
              <TaskForm onCreate={handleCreate} creating={creating} />
              <p className="mt-3 hidden text-xs leading-relaxed text-subtle lg:block">
                Consejo: usa las notas para registrar el enlace de la vacante o el siguiente paso.
              </p>
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3
                    id="tasks-list-title"
                    className="font-display text-xl font-semibold tracking-tight text-fg sm:text-2xl"
                  >
                    Tareas de postulación
                  </h3>
                  <p className="mt-1 text-sm text-muted" aria-live="polite">
                    {counts.pendientes} pendientes · {counts.completadas} completadas ·{" "}
                    {counts.todas} en total
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    void reload();
                  }}
                  disabled={loading}
                  aria-label="Actualizar tareas"
                  className={buttonClasses({
                    variant: "ghost",
                    size: "sm",
                    className: "border border-line",
                  })}
                >
                  <RefreshCw
                    className={cn("size-4", loading && "animate-spin")}
                    aria-hidden="true"
                  />
                  Actualizar
                </button>
              </div>

              <div
                role="group"
                aria-label="Filtrar tareas"
                className="mt-4 flex flex-wrap items-center gap-2"
              >
                {FILTERS.map((item) => {
                  const active = filter === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={active}
                      aria-label={item.label}
                      onClick={() => setFilter(item.id)}
                      className={cn(
                        "inline-flex min-h-10 items-center gap-2 rounded-xl border px-3.5 text-sm font-medium transition-colors",
                        active
                          ? "border-accent/50 bg-accent/15 text-accent"
                          : "border-line bg-panel/60 text-muted hover:border-line-strong hover:text-fg",
                      )}
                    >
                      {item.label}
                      <span
                        aria-hidden="true"
                        className={cn(
                          "rounded-md px-1.5 py-0.5 font-mono text-[11px] tabular-nums",
                          active ? "bg-accent/20 text-accent" : "bg-panel-2 text-subtle",
                        )}
                      >
                        {counts[item.id]}
                      </span>
                    </button>
                  );
                })}
              </div>

              {actionError && (
                <div
                  role="alert"
                  className="mt-4 flex items-start gap-3 rounded-xl border border-danger/35 bg-danger/10 p-4 text-sm leading-relaxed text-fg"
                >
                  <AlertTriangle className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden="true" />
                  <p className="min-w-0 flex-1">{actionError}</p>
                  <button
                    type="button"
                    onClick={clearActionError}
                    aria-label="Cerrar mensaje de error"
                    className="-m-1 rounded-lg p-1.5 text-muted transition-colors hover:text-fg"
                  >
                    <X className="size-4" aria-hidden="true" />
                  </button>
                </div>
              )}

              {error && tasks.length > 0 && (
                <div
                  role="alert"
                  className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/35 bg-danger/10 p-4 text-sm leading-relaxed text-fg"
                >
                  <span className="flex min-w-0 items-start gap-2.5">
                    <AlertTriangle
                      className="mt-0.5 size-4 shrink-0 text-danger"
                      aria-hidden="true"
                    />
                    <span>No se pudieron actualizar las tareas. {error}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      void reload();
                    }}
                    className={buttonClasses({ variant: "danger", size: "sm" })}
                  >
                    <RefreshCw className="size-4" aria-hidden="true" />
                    Reintentar
                  </button>
                </div>
              )}

              <div className="mt-5">
                {loading && tasks.length === 0 ? (
                  <LoadingState />
                ) : error && tasks.length === 0 ? (
                  <ErrorState
                    message={error}
                    onRetry={() => {
                      void reload();
                    }}
                  />
                ) : visible.length === 0 ? (
                  <EmptyState
                    filter={filter}
                    total={counts.todas}
                    onShowAll={() => setFilter("todas")}
                  />
                ) : (
                  <ul className="space-y-3" aria-label="Lista de tareas">
                    {visible.map((task) => (
                      <li key={task.id}>
                        <TaskItem
                          task={task}
                          pending={pendingIds.has(task.id)}
                          onToggle={toggleTask}
                          onUpdate={updateTask}
                          onDelete={handleDelete}
                        />
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <p className="sr-only" role="status" aria-live="polite">
                {notice}
              </p>
            </div>
          </div>
        </section>

        {/* 02 · Coincidencia ATS */}
        <AtsMatchSection />

        {/* 03 · Preparación de entrevistas */}
        <InterviewSection />
      </div>
    </PanelShell>
  );
}
