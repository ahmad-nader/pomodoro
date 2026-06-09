"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

const STORAGE_KEY = "pomodoro_session";
const MODES = [
  { label: "Pomodoro", seconds: 25 * 60 },
  { label: "Short break", seconds: 5 * 60 },
  { label: "Long break", seconds: 15 * 60 },
  { label: "Custom", seconds: 0 },
] as const;

type Mode = (typeof MODES)[number];

interface StoredSession {
  startedAt: string;
  durationSeconds: number;
  label: string;
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${pad(m)}:${pad(s)}`;
}

async function recordSession(stored: StoredSession) {
  const endedAt = new Date(
    new Date(stored.startedAt).getTime() + stored.durationSeconds * 1000
  ).toISOString();
  await fetch("/api/sessions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      startedAt: stored.startedAt,
      endedAt,
      durationSeconds: stored.durationSeconds,
      label: stored.label,
    }),
  });
}

export default function PomodoroTimer() {
  const [mode, setMode] = useState<Mode>(MODES[0]);
  const [customMinutes, setCustomMinutes] = useState(30);
  const [timeLeft, setTimeLeft] = useState(MODES[0].seconds);
  const [running, setRunning] = useState(false);
  const [sessionLabel, setSessionLabel] = useState("Focus");
  const startedAtRef = useRef<Date | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const router = useRouter();

  const totalSeconds = mode.label === "Custom" ? customMinutes * 60 : mode.seconds;

  // On mount: check localStorage for an in-progress or missed session
  useEffect(() => {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    try {
      const stored: StoredSession = JSON.parse(raw);
      const startedAt = new Date(stored.startedAt);
      const deadline = startedAt.getTime() + stored.durationSeconds * 1000;
      const now = Date.now();
      if (deadline > now) {
        // Resume
        const remaining = Math.round((deadline - now) / 1000);
        setTimeLeft(remaining);
        setSessionLabel(stored.label);
        startedAtRef.current = startedAt;
        setRunning(true);
      } else {
        // Completed while tab was closed — record silently
        recordSession(stored).finally(() => localStorage.removeItem(STORAGE_KEY));
      }
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
  }, []);

  // Countdown tick
  useEffect(() => {
    if (!running) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }
    intervalRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(intervalRef.current!);
          setRunning(false);
          // Record completed session
          const stored = localStorage.getItem(STORAGE_KEY);
          if (stored) {
            try {
              recordSession(JSON.parse(stored) as StoredSession).finally(() => {
                localStorage.removeItem(STORAGE_KEY);
                router.refresh();
              });
            } catch {
              localStorage.removeItem(STORAGE_KEY);
            }
          }
          return totalSeconds;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(intervalRef.current!);
  }, [running]);

  function handleStart() {
    const now = new Date();
    startedAtRef.current = now;
    // Use current timeLeft as duration — handles both fresh starts and resumes
    const stored: StoredSession = {
      startedAt: now.toISOString(),
      durationSeconds: timeLeft,
      label: sessionLabel,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
    setRunning(true);
  }

  function handleStop() {
    localStorage.removeItem(STORAGE_KEY);
    setRunning(false);
    startedAtRef.current = null;
    // timeLeft stays where it is — user can resume or reset manually
  }

  function handleReset() {
    setTimeLeft(totalSeconds);
  }

  function handleModeChange(m: Mode) {
    if (running) return;
    setMode(m);
    setTimeLeft(m.label === "Custom" ? customMinutes * 60 : m.seconds);
  }

  const progress = totalSeconds > 0 ? (totalSeconds - timeLeft) / totalSeconds : 0;
  const circumference = 2 * Math.PI * 90;

  return (
    <div className="flex flex-col items-center gap-6">
      {/* Mode tabs */}
      <div className="flex gap-2 bg-neutral-800 rounded-lg p-1">
        {MODES.map((m) => (
          <button
            key={m.label}
            onClick={() => handleModeChange(m)}
            disabled={running}
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
              mode.label === m.label
                ? "bg-red-500 text-white"
                : "text-neutral-400 hover:text-white disabled:opacity-50"
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* Circular timer */}
      <div className="relative w-52 h-52 flex items-center justify-center">
        <svg className="absolute inset-0 -rotate-90" width="208" height="208">
          <circle cx="104" cy="104" r="90" fill="none" stroke="#262626" strokeWidth="8" />
          <circle
            cx="104"
            cy="104"
            r="90"
            fill="none"
            stroke="#ef4444"
            strokeWidth="8"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - progress)}
            strokeLinecap="round"
            className="transition-all duration-1000"
          />
        </svg>
        <span className="text-5xl font-mono font-bold text-white tabular-nums">
          {formatTime(timeLeft)}
        </span>
      </div>

      {/* Custom duration input */}
      {mode.label === "Custom" && !running && (
        <div className="flex items-center gap-2">
          <input
            type="number"
            min={1}
            max={180}
            value={customMinutes}
            onChange={(e) => {
              const v = Number(e.target.value);
              setCustomMinutes(v);
              setTimeLeft(v * 60);
            }}
            className="w-20 bg-neutral-800 border border-neutral-700 text-white rounded-lg px-3 py-1.5 text-sm text-center"
          />
          <span className="text-neutral-400 text-sm">minutes</span>
        </div>
      )}

      {/* Label input */}
      {!running && (
        <input
          type="text"
          value={sessionLabel}
          onChange={(e) => setSessionLabel(e.target.value)}
          placeholder="Session label…"
          className="bg-neutral-800 border border-neutral-700 text-white rounded-lg px-4 py-2 text-sm w-48 text-center placeholder:text-neutral-500"
        />
      )}

      {/* Controls */}
      {running ? (
        <button
          onClick={handleStop}
          className="bg-neutral-700 hover:bg-neutral-600 text-white font-semibold px-8 py-3 rounded-xl transition-colors"
        >
          Stop
        </button>
      ) : timeLeft > 0 && timeLeft < totalSeconds ? (
        <div className="flex gap-3">
          <button
            onClick={handleStart}
            className="bg-red-500 hover:bg-red-400 text-white font-semibold px-8 py-3 rounded-xl transition-colors"
          >
            Resume
          </button>
          <button
            onClick={handleReset}
            className="bg-neutral-700 hover:bg-neutral-600 text-white font-semibold px-6 py-3 rounded-xl transition-colors"
          >
            Reset
          </button>
        </div>
      ) : (
        <button
          onClick={handleStart}
          className="bg-red-500 hover:bg-red-400 text-white font-semibold px-8 py-3 rounded-xl transition-colors"
        >
          Start
        </button>
      )}
    </div>
  );
}
