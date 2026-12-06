"use client";

import { useState, type FormEvent } from "react";
import { Check, Minus, Plus, X } from "lucide-react";
import Stepper from "@/components/ui/Stepper";
import { isTempTask, useCreateTask, useDeleteTask, useTasks, useUpdateTask } from "@/hooks/use-tasks";
import type { TaskChanges, TaskItem } from "@/types/task.types";

interface TasksProps {
  initialTasks: TaskItem[];
}

const formatPomos = (n: number) => `${n} pomo`;

export default function Tasks({ initialTasks }: TasksProps) {
  const { data: tasks } = useTasks(initialTasks);
  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();
  const [newTitle, setNewTitle] = useState("");
  const [newExpected, setNewExpected] = useState(1);

  const doneCount = tasks.filter((t) => t.completed).length;
  const hasError = createTask.isError || updateTask.isError || deleteTask.isError;

  function handleAdd(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const title = newTitle.trim();
    if (!title) return;
    createTask.mutate({ title, expectedPomodoros: newExpected });
    setNewTitle("");
    setNewExpected(1);
  }

  function update(id: string, changes: TaskChanges) {
    if (isTempTask(id)) return;
    updateTask.mutate({ id, changes });
  }

  return (
    <section
      aria-labelledby="tasks-title"
      className="flex min-h-64 flex-1 flex-col gap-1 rounded-2xl border border-neutral-800 bg-neutral-900 px-4 pb-3 pt-4"
    >
      <div className="flex shrink-0 items-baseline justify-between pb-1.5">
        <h2 id="tasks-title" className="text-[15px] font-semibold">
          Today’s tasks
        </h2>
        {tasks.length > 0 && (
          <span className="text-xs text-neutral-400">
            {doneCount} of {tasks.length} done
          </span>
        )}
      </div>

      <ul className="-mx-2 flex min-h-0 flex-1 flex-col overflow-y-auto">
        {tasks.length === 0 && (
          <li className="px-2 py-3 text-sm text-neutral-400">No tasks yet. Add one below.</li>
        )}
        {tasks.map((task) => (
          <TaskRow
            key={task.id}
            task={task}
            onToggle={() => update(task.id, { completed: !task.completed })}
            onChangeCount={(delta) =>
              update(task.id, { actualPomodoros: Math.max(0, task.actualPomodoros + delta) })
            }
            onDelete={() => deleteTask.mutate(task.id)}
          />
        ))}
      </ul>

      {hasError && (
        <p role="alert" className="shrink-0 text-xs text-red-400">
          Couldn’t save that change. It’s been undone.
        </p>
      )}

      <form
        onSubmit={handleAdd}
        className="mt-1 flex shrink-0 flex-wrap items-center gap-2 border-t border-neutral-800 pt-2.5"
      >
        <label htmlFor="new-task" className="sr-only">
          New task
        </label>
        <input
          id="new-task"
          type="text"
          value={newTitle}
          maxLength={200}
          onChange={(e) => setNewTitle(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") setNewTitle("");
          }}
          placeholder="Add a task…"
          className="h-10 min-w-0 flex-[1_1_200px] rounded-[10px] border border-neutral-700 bg-neutral-950 px-3 text-sm text-white placeholder:text-neutral-500 focus:border-neutral-500 focus:outline-none"
        />
        <Stepper
          value={newExpected}
          onChange={setNewExpected}
          min={1}
          max={20}
          format={formatPomos}
          decrementLabel="Fewer pomodoros"
          incrementLabel="More pomodoros"
        />
        <button
          type="submit"
          disabled={!newTitle.trim()}
          className="h-10 rounded-[10px] bg-neutral-200 px-4 text-sm font-semibold text-neutral-950 transition-colors hover:bg-white disabled:opacity-40"
        >
          Add
        </button>
      </form>
    </section>
  );
}

interface TaskRowProps {
  task: TaskItem;
  onToggle: () => void;
  onChangeCount: (delta: number) => void;
  onDelete: () => void;
}

function TaskRow({ task, onToggle, onChangeCount, onDelete }: TaskRowProps) {
  const pending = isTempTask(task.id);
  const pipCount = Math.max(task.expectedPomodoros, task.actualPomodoros);
  const smallButton =
    "flex h-8 w-8 items-center justify-center rounded-lg text-neutral-400 transition-colors hover:bg-neutral-800 hover:text-white disabled:opacity-30 disabled:hover:bg-transparent";

  return (
    <li className={`group flex min-h-12 items-center gap-2.5 rounded-[10px] px-2 ${pending ? "opacity-60" : ""}`}>
      <button
        type="button"
        role="checkbox"
        aria-checked={task.completed}
        aria-label={task.title}
        disabled={pending}
        onClick={onToggle}
        className="-ml-2 flex h-9 w-9 shrink-0 items-center justify-center"
      >
        <span
          className={`flex h-5 w-5 items-center justify-center rounded-md border-[1.5px] transition-colors ${
            task.completed ? "border-neutral-400 bg-neutral-400" : "border-neutral-500 group-hover:border-neutral-300"
          }`}
        >
          {task.completed && <Check size={12} strokeWidth={3.5} className="text-neutral-950" aria-hidden />}
        </span>
      </button>

      <span
        className={`min-w-0 flex-1 truncate text-sm ${
          task.completed ? "text-neutral-400 line-through decoration-neutral-500" : "text-white"
        }`}
      >
        {task.title}
      </span>

      <div className="flex shrink-0 gap-1" aria-hidden>
        {Array.from({ length: pipCount }).map((_, j) => (
          <span
            key={j}
            className={`h-2 w-2 rounded-full ${
              j < task.actualPomodoros ? (task.completed ? "bg-neutral-500" : "bg-red-500") : "bg-neutral-700"
            }`}
          />
        ))}
      </div>
      <span className="w-8 shrink-0 text-right text-xs tabular-nums text-neutral-400">
        <span className="sr-only">Pomodoros: </span>
        {task.actualPomodoros}/{task.expectedPomodoros}
      </span>

      <div className="flex shrink-0 gap-0.5">
        <button
          type="button"
          aria-label={`Remove a pomodoro from ${task.title}`}
          disabled={pending || task.actualPomodoros === 0}
          onClick={() => onChangeCount(-1)}
          className={smallButton}
        >
          <Minus size={14} aria-hidden />
        </button>
        <button
          type="button"
          aria-label={`Add a pomodoro to ${task.title}`}
          disabled={pending}
          onClick={() => onChangeCount(1)}
          className={smallButton}
        >
          <Plus size={14} aria-hidden />
        </button>
        <button
          type="button"
          aria-label={`Delete ${task.title}`}
          onClick={onDelete}
          className={`${smallButton} opacity-0 hover:text-red-400 focus-visible:opacity-100 group-hover:opacity-100`}
        >
          <X size={14} aria-hidden />
        </button>
      </div>
    </li>
  );
}
