import { useCallback, useEffect, useRef, useState } from "react";
import {
  createTask as apiCreateTask,
  deleteTask as apiDeleteTask,
  getErrorMessage,
  listTasks,
  TasksApiError,
  updateTask as apiUpdateTask,
  type Task,
  type TaskCreateInput,
  type TaskUpdateInput,
} from "../lib/tasksApi";

export type TaskFilter = "todas" | "pendientes" | "completadas";

/** Orden estable: pendientes primero y, dentro de cada grupo, las más recientes arriba. */
export function sortTasks(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    const timeA = Date.parse(a.createdAt);
    const timeB = Date.parse(b.createdAt);
    if (!Number.isNaN(timeA) && !Number.isNaN(timeB) && timeA !== timeB) return timeB - timeA;
    return a.id.localeCompare(b.id);
  });
}

export interface UseTasksOptions {
  /** Se invoca cuando `/api/tasks` responde 401 (sesión caducada o no válida). */
  onUnauthorized?: () => void;
}

export interface UseTasksResult {
  tasks: Task[];
  loading: boolean;
  error: string | null;
  actionError: string | null;
  creating: boolean;
  pendingIds: ReadonlySet<string>;
  reload: () => Promise<void>;
  createTask: (input: TaskCreateInput) => Promise<Task>;
  updateTask: (id: string, patch: TaskUpdateInput) => Promise<Task>;
  toggleTask: (id: string) => Promise<boolean>;
  deleteTask: (id: string) => Promise<boolean>;
  clearActionError: () => void;
}

/**
 * Estado y operaciones del panel de tareas contra `/api/tasks`.
 * - Carga inicial con estados de carga/error y reintento.
 * - Crear: espera la respuesta del servidor (el formulario muestra errores de validación).
 * - Completar / editar / eliminar: actualización optimista con reversión si el servidor falla.
 * - Un 401 avisa vía `onUnauthorized` para que la app refresque la sesión y vuelva al login.
 */
export function useTasks(options: UseTasksOptions = {}): UseTasksResult {
  const { onUnauthorized } = options;
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [pendingIds, setPendingIds] = useState<ReadonlySet<string>>(() => new Set<string>());

  const tasksRef = useRef<Task[]>([]);
  const requestIdRef = useRef(0);
  const mountedRef = useRef(true);
  const onUnauthorizedRef = useRef(onUnauthorized);

  useEffect(() => {
    onUnauthorizedRef.current = onUnauthorized;
  }, [onUnauthorized]);

  /** Si el error es un 401 de la API, avisa a la app y devuelve `true`. */
  const notifyUnauthorized = useCallback((err: unknown): boolean => {
    if (err instanceof TasksApiError && err.status === 401) {
      onUnauthorizedRef.current?.();
      return true;
    }
    return false;
  }, []);

  /** Aplica un cambio al estado y mantiene el ref sincronizado para lecturas inmediatas. */
  const commitTasks = useCallback((updater: (prev: Task[]) => Task[]) => {
    const next = updater(tasksRef.current);
    tasksRef.current = next;
    setTasks(next);
  }, []);

  const markPending = useCallback((id: string, value: boolean) => {
    if (!mountedRef.current) return;
    setPendingIds((prev) => {
      const next = new Set(prev);
      if (value) next.add(id);
      else next.delete(id);
      return next;
    });
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const reload = useCallback(async (): Promise<void> => {
    const requestId = ++requestIdRef.current;
    if (mountedRef.current) {
      setLoading(true);
      setError(null);
    }
    try {
      const list = await listTasks();
      if (!mountedRef.current || requestId !== requestIdRef.current) return;
      const sorted = sortTasks(list);
      tasksRef.current = sorted;
      setTasks(sorted);
    } catch (err) {
      if (!mountedRef.current || requestId !== requestIdRef.current) return;
      notifyUnauthorized(err);
      setError(getErrorMessage(err));
    } finally {
      if (mountedRef.current && requestId === requestIdRef.current) setLoading(false);
    }
  }, [notifyUnauthorized]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const createTask = useCallback(
    async (input: TaskCreateInput): Promise<Task> => {
      if (mountedRef.current) setCreating(true);
      try {
        const created = await apiCreateTask(input);
        commitTasks((prev) => sortTasks([created, ...prev.filter((task) => task.id !== created.id)]));
        if (mountedRef.current) setActionError(null);
        return created;
      } catch (err) {
        notifyUnauthorized(err);
        throw err;
      } finally {
        if (mountedRef.current) setCreating(false);
      }
    },
    [commitTasks, notifyUnauthorized],
  );

  const updateTask = useCallback(
    async (id: string, patch: TaskUpdateInput): Promise<Task> => {
      const snapshot = tasksRef.current.find((task) => task.id === id);
      if (!snapshot) throw new Error("La tarea ya no existe en la lista.");

      markPending(id, true);
      commitTasks((prev) =>
        prev.map((task) =>
          task.id === id ? { ...task, ...patch, updatedAt: new Date().toISOString() } : task,
        ),
      );

      try {
        const updated = await apiUpdateTask(id, patch);
        commitTasks((prev) => prev.map((task) => (task.id === id ? updated : task)));
        if (mountedRef.current) setActionError(null);
        return updated;
      } catch (err) {
        commitTasks((prev) => prev.map((task) => (task.id === id ? snapshot : task)));
        notifyUnauthorized(err);
        throw err;
      } finally {
        markPending(id, false);
      }
    },
    [commitTasks, markPending, notifyUnauthorized],
  );

  const toggleTask = useCallback(
    async (id: string): Promise<boolean> => {
      const current = tasksRef.current.find((task) => task.id === id);
      if (!current) return false;

      const nextCompleted = !current.completed;
      if (mountedRef.current) setActionError(null);
      markPending(id, true);
      // Sin reordenar: la tarjeta se queda en su sitio para no perder el foco ni saltar.
      commitTasks((prev) =>
        prev.map((task) => (task.id === id ? { ...task, completed: nextCompleted } : task)),
      );

      try {
        const updated = await apiUpdateTask(id, { completed: nextCompleted });
        // Al confirmar el servidor, reordenamos (pendientes primero) para coincidir con GET.
        commitTasks((prev) => sortTasks(prev.map((task) => (task.id === id ? updated : task))));
        return true;
      } catch (err) {
        commitTasks((prev) => prev.map((task) => (task.id === id ? current : task)));
        if (!notifyUnauthorized(err) && mountedRef.current) {
          setActionError(
            `No se pudo ${nextCompleted ? "completar" : "reabrir"} la tarea «${current.title}». ${getErrorMessage(err)}`,
          );
        }
        return false;
      } finally {
        markPending(id, false);
      }
    },
    [commitTasks, markPending, notifyUnauthorized],
  );

  const deleteTask = useCallback(
    async (id: string): Promise<boolean> => {
      const current = tasksRef.current.find((task) => task.id === id);
      if (!current) return false;

      if (mountedRef.current) setActionError(null);
      markPending(id, true);
      commitTasks((prev) => prev.filter((task) => task.id !== id));

      try {
        await apiDeleteTask(id);
        markPending(id, false);
        return true;
      } catch (err) {
        commitTasks((prev) => sortTasks([...prev.filter((task) => task.id !== id), current]));
        if (!notifyUnauthorized(err) && mountedRef.current) {
          setActionError(`No se pudo eliminar la tarea «${current.title}». ${getErrorMessage(err)}`);
        }
        markPending(id, false);
        return false;
      }
    },
    [commitTasks, markPending, notifyUnauthorized],
  );

  const clearActionError = useCallback(() => setActionError(null), []);

  return {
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
  };
}
