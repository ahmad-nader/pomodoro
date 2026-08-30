"use client";

import { useRef, useState } from "react";

export interface TaskItem {
  id: string;
  title: string;
  expectedPomodoros: number;
  actualPomodoros: number;
  completed: boolean;
  createdAt: string;
}

interface TasksProps {
  initialTasks: TaskItem[];
}

export default function Tasks({ initialTasks }: TasksProps) {
  const [tasks, setTasks] = useState<TaskItem[]>(initialTasks);
  const [adding, setAdding] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newExpected, setNewExpected] = useState(1);
  const titleInputRef = useRef<HTMLInputElement>(null);

  async function addTask() {
    const title = newTitle.trim();
    if (!title) return;

    const tempId = `temp-${Date.now()}`;
    const optimistic: TaskItem = {
      id: tempId,
      title,
      expectedPomodoros: newExpected,
      actualPomodoros: 0,
      completed: false,
      createdAt: new Date().toISOString(),
    };

    setTasks((prev) => [...prev, optimistic]);
    setNewTitle("");
    setNewExpected(1);
    setAdding(false);

    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, expectedPomodoros: newExpected }),
    });
    const created = (await res.json()) as TaskItem;
    setTasks((prev) => prev.map((t) => (t.id === tempId ? created : t)));
  }

  async function toggleComplete(id: string) {
    const task = tasks.find((t) => t.id === id);
    if (!task || id.startsWith("temp-")) return;
    const next = !task.completed;
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, completed: next } : t)));
    await fetch(`/api/tasks/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ completed: next }),
    });
  }

  async function changeActual(id: string, delta: number) {
    if (id.startsWith("temp-")) return;
    const task = tasks.find((t) => t.id === id);
    if (!task) return;
    const next = Math.max(0, task.actualPomodoros + delta);
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, actualPomodoros: next } : t)));
    await fetch(`/api/tasks/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ actualPomodoros: next }),
    });
  }

  async function deleteTask(id: string) {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    if (!id.startsWith("temp-")) {
      await fetch(`/api/tasks/${id}`, { method: "DELETE" });
    }
  }

  function openAdding() {
    setAdding(true);
    setTimeout(() => titleInputRef.current?.focus(), 0);
  }

  function cancelAdding() {
    setAdding(false);
    setNewTitle("");
    setNewExpected(1);
  }

  return (
    <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4 flex flex-col gap-3 flex-1 min-h-0">
      {/* Header */}
      <div className="flex items-center justify-between shrink-0">
        <p className="text-xs text-neutral-400">Tasks</p>
        {!adding && (
          <button
            onClick={openAdding}
            className="text-xs px-2 py-0.5 rounded border border-neutral-700 bg-neutral-800 text-neutral-400 hover:bg-neutral-700 hover:text-white transition-colors"
          >
            + Add
          </button>
        )}
      </div>

      {/* Task list */}
      <div className="flex flex-col flex-1 min-h-0 overflow-y-auto">
        {tasks.length === 0 && !adding && (
          <p className="text-xs text-neutral-600 py-2">No tasks yet today.</p>
        )}

        {tasks.map((task, i) => (
          <div
            key={task.id}
            className={`flex items-center gap-3 py-2 group ${
              i < tasks.length - 1 || adding ? "border-b border-neutral-800" : ""
            }`}
          >
            {/* Checkbox */}
            <button
              onClick={() => toggleComplete(task.id)}
              className={`w-3.5 h-3.5 rounded shrink-0 border flex items-center justify-center transition-colors ${
                task.completed
                  ? "border-neutral-600 bg-neutral-700"
                  : "border-neutral-600 hover:border-neutral-400"
              }`}
            >
              {task.completed && (
                <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                  <path d="M1.5 4L3 5.5L6.5 2" stroke="#a3a3a3" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </button>

            {/* Title */}
            <span
              className={`text-sm flex-1 min-w-0 truncate ${
                task.completed ? "text-neutral-500 line-through decoration-neutral-600" : "text-white"
              }`}
            >
              {task.title}
            </span>

            {/* Pomodoro dots */}
            <div className="flex items-center gap-0.5 shrink-0">
              {Array.from({ length: Math.max(task.expectedPomodoros, task.actualPomodoros) }).map((_, j) => (
                <span
                  key={j}
                  className={`text-sm leading-none ${
                    j < task.actualPomodoros ? "text-red-500" : "text-neutral-700"
                  }`}
                >
                  ●
                </span>
              ))}
            </div>

            {/* Actual / expected */}
            <span className="text-xs text-neutral-500 tabular-nums w-7 text-right shrink-0">
              {task.actualPomodoros}/{task.expectedPomodoros}
            </span>

            {/* +/- controls */}
            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={() => changeActual(task.id, -1)}
                disabled={task.actualPomodoros === 0}
                className="w-5 h-5 rounded text-xs text-neutral-500 hover:text-white hover:bg-neutral-700 transition-colors disabled:opacity-30 disabled:cursor-default flex items-center justify-center"
              >
                −
              </button>
              <button
                onClick={() => changeActual(task.id, 1)}
                className="w-5 h-5 rounded text-xs text-neutral-500 hover:text-white hover:bg-neutral-700 transition-colors flex items-center justify-center"
              >
                +
              </button>
            </div>

            {/* Delete */}
            <button
              onClick={() => deleteTask(task.id)}
              className="text-neutral-700 hover:text-red-400 transition-colors text-sm leading-none shrink-0 opacity-0 group-hover:opacity-100"
            >
              ×
            </button>
          </div>
        ))}

        {/* Add form */}
        {adding && (
          <div className="flex items-center gap-3 py-2">
            <div className="w-3.5 h-3.5 shrink-0 rounded border border-neutral-700" />
            <input
              ref={titleInputRef}
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") addTask();
                if (e.key === "Escape") cancelAdding();
              }}
              placeholder="Task name…"
              className="flex-1 bg-transparent text-sm text-white placeholder:text-neutral-600 outline-none min-w-0"
            />
            <div className="flex items-center gap-1 shrink-0 text-xs text-neutral-500">
              <button onClick={() => setNewExpected((n) => Math.max(1, n - 1))} className="w-5 h-5 flex items-center justify-center rounded hover:bg-neutral-700 hover:text-white transition-colors">−</button>
              <span className="w-4 text-center tabular-nums text-neutral-300">{newExpected}</span>
              <button onClick={() => setNewExpected((n) => Math.min(20, n + 1))} className="w-5 h-5 flex items-center justify-center rounded hover:bg-neutral-700 hover:text-white transition-colors">+</button>
              <span className="ml-1">pomo</span>
            </div>
            <button
              onClick={addTask}
              disabled={!newTitle.trim()}
              className="text-xs px-2 py-0.5 rounded border border-neutral-700 bg-neutral-800 text-neutral-300 hover:bg-neutral-700 hover:text-white transition-colors disabled:opacity-40 disabled:cursor-default shrink-0"
            >
              Save
            </button>
            <button onClick={cancelAdding} className="text-neutral-600 hover:text-neutral-300 text-sm transition-colors shrink-0">
              ×
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
