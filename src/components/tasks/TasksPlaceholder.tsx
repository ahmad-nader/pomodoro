const PLACEHOLDER_TASKS = [
  { id: 1, title: "Design new landing page", expected: 4, completed: 2 },
  { id: 2, title: "Fix authentication bug", expected: 3, completed: 3 },
  { id: 3, title: "Write unit tests", expected: 2, completed: 0 },
  { id: 4, title: "Review pull requests", expected: 1, completed: 1 },
];

export default function TasksPlaceholder() {
  return (
    <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 h-full flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-neutral-400">Tasks</p>
        <button
          disabled
          className="text-xs px-2 py-0.5 rounded border border-neutral-800 text-neutral-600 cursor-not-allowed"
        >
          + Add
        </button>
      </div>

      <div className="flex flex-col">
        {PLACEHOLDER_TASKS.map((task, i) => {
          const done = task.completed >= task.expected && task.expected > 0;
          return (
            <div
              key={task.id}
              className={`flex items-center gap-3 py-2.5 ${i < PLACEHOLDER_TASKS.length - 1 ? "border-b border-neutral-800" : ""}`}
            >
              {/* Checkbox */}
              <div className={`w-3.5 h-3.5 rounded shrink-0 border ${done ? "border-neutral-600 bg-neutral-700" : "border-neutral-600"} flex items-center justify-center`}>
                {done && (
                  <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                    <path d="M1.5 4L3 5.5L6.5 2" stroke="#a3a3a3" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </div>

              {/* Title */}
              <span className={`text-sm flex-1 ${done ? "text-neutral-500 line-through decoration-neutral-600" : "text-white"}`}>
                {task.title}
              </span>

              {/* Pomodoro dots */}
              <div className="flex items-center gap-0.5">
                {Array.from({ length: task.expected }).map((_, j) => (
                  <span
                    key={j}
                    className={`text-base leading-none ${j < task.completed ? "text-red-500" : "text-neutral-700"}`}
                  >
                    ●
                  </span>
                ))}
              </div>

              {/* Numeric */}
              <span className="text-xs text-neutral-500 w-8 text-right tabular-nums">
                {task.completed}/{task.expected}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
