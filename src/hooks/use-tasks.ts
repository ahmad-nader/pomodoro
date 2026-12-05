import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import type { NewTask, TaskChanges, TaskItem } from "@/types/task.types";

const TASKS_KEY = ["tasks", "today"] as const;

const TaskSchema = z.object({
  id: z.string(),
  title: z.string(),
  expectedPomodoros: z.number(),
  actualPomodoros: z.number(),
  completed: z.boolean(),
  createdAt: z.string(),
});

/** Tasks created optimistically have a temporary id until the server responds. */
export function isTempTask(id: string) {
  return id.startsWith("temp-");
}

async function fetchTasks(): Promise<TaskItem[]> {
  const res = await fetch("/api/tasks");
  if (!res.ok) throw new Error(`Failed to load tasks (${res.status})`);
  return z.array(TaskSchema).parse(await res.json());
}

export function useTasks(initialTasks: TaskItem[]) {
  return useQuery({ queryKey: TASKS_KEY, queryFn: fetchTasks, initialData: initialTasks });
}

export function useCreateTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: NewTask) => {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (!res.ok) throw new Error(`Failed to create task (${res.status})`);
      return TaskSchema.parse(await res.json());
    },
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: TASKS_KEY });
      const previous = queryClient.getQueryData<TaskItem[]>(TASKS_KEY);
      const tempId = `temp-${crypto.randomUUID()}`;
      queryClient.setQueryData<TaskItem[]>(TASKS_KEY, (prev = []) => [
        ...prev,
        {
          id: tempId,
          ...input,
          actualPomodoros: 0,
          completed: false,
          createdAt: new Date().toISOString(),
        },
      ]);
      return { previous, tempId };
    },
    onError: (_error, _input, context) => {
      queryClient.setQueryData(TASKS_KEY, context?.previous);
    },
    onSuccess: (task, _input, context) => {
      queryClient.setQueryData<TaskItem[]>(TASKS_KEY, (prev = []) =>
        prev.map((t) => (t.id === context?.tempId ? task : t)),
      );
    },
  });
}

export function useUpdateTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, changes }: { id: string; changes: TaskChanges }) => {
      const res = await fetch(`/api/tasks/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(changes),
      });
      if (!res.ok) throw new Error(`Failed to update task (${res.status})`);
    },
    onMutate: async ({ id, changes }) => {
      await queryClient.cancelQueries({ queryKey: TASKS_KEY });
      const previous = queryClient.getQueryData<TaskItem[]>(TASKS_KEY);
      queryClient.setQueryData<TaskItem[]>(TASKS_KEY, (prev = []) =>
        prev.map((t) => (t.id === id ? { ...t, ...changes } : t)),
      );
      return { previous };
    },
    onError: (_error, _vars, context) => {
      queryClient.setQueryData(TASKS_KEY, context?.previous);
    },
  });
}

export function useDeleteTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      if (isTempTask(id)) return;
      const res = await fetch(`/api/tasks/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error(`Failed to delete task (${res.status})`);
    },
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: TASKS_KEY });
      const previous = queryClient.getQueryData<TaskItem[]>(TASKS_KEY);
      queryClient.setQueryData<TaskItem[]>(TASKS_KEY, (prev = []) => prev.filter((t) => t.id !== id));
      return { previous };
    },
    onError: (_error, _id, context) => {
      queryClient.setQueryData(TASKS_KEY, context?.previous);
    },
  });
}
