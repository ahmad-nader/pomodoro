"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { DailyPlan } from "@/lib/plan";

const STORAGE_KEY = "pomodoro_session";

type ModeLabel = "Pomodoro" | "Short break" | "Long break" | "Custom";

interface TimerSettings {
  pomodoroDuration: number;
  shortBreakDuration: number;
  longBreakDuration: number;
}

interface StoredSession {
  startedAt: string;
  durationSeconds: number;
  label: string;
}

export interface PomodoroTimerProps {
  initialSettings: TimerSettings;
  todaySessions: number;
  dailyPlan: DailyPlan;
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${pad(m)}:${pad(s)}`;
}

function playCompletionSound() {
  const ctx = new AudioContext();
  const gain = ctx.createGain();
  gain.connect(ctx.destination);
  [[880, 0], [1100, 0.15], [1320, 0.3]].forEach(([freq, delay]) => {
    const osc = ctx.createOscillator();
    osc.connect(gain);
    osc.type = "sine";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.25, ctx.currentTime + delay);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + 0.8);
    osc.start(ctx.currentTime + delay);
    osc.stop(ctx.currentTime + delay + 0.8);
  });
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

export default function PomodoroTimer({ initialSettings, todaySessions, dailyPlan }: PomodoroTimerProps) {
  const [settings, setSettings] = useState<TimerSettings>(initialSettings);
  const [mode, setMode] = useState<ModeLabel>("Pomodoro");
  const [customMinutes, setCustomMinutes] = useState(30);
  const [timeLeft, setTimeLeft] = useState(initialSettings.pomodoroDuration);
  const [running, setRunning] = useState(false);
  const [sessionLabel, setSessionLabel] = useState("Focus");
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const totalSecondsRef = useRef(initialSettings.pomodoroDuration);
  const router = useRouter();

  // True when the next Pomodoro session is the final partial one to hit the daily goal
  const isLastSession =
    !running &&
    mode === "Pomodoro" &&
    dailyPlan.totalSessions > 0 &&
    todaySessions === dailyPlan.totalSessions - 1 &&
    dailyPlan.lastSessionDuration < settings.pomodoroDuration;

  const totalSeconds =
    mode === "Custom" ? customMinutes * 60 :
    mode === "Pomodoro" ? (isLastSession ? dailyPlan.lastSessionDuration : settings.pomodoroDuration) :
    mode === "Short break" ? settings.shortBreakDuration :
    settings.longBreakDuration;

  totalSecondsRef.current = totalSeconds;

  // When todaySessions updates (post-session router.refresh), sync timeLeft if we're
  // at a natural "full duration" boundary so the last-session shortening takes effect.
  useEffect(() => {
    if (running || mode !== "Pomodoro") return;
    if (timeLeft === settings.pomodoroDuration || timeLeft === dailyPlan.lastSessionDuration) {
      setTimeLeft(
        todaySessions === dailyPlan.totalSessions - 1 &&
        dailyPlan.lastSessionDuration < settings.pomodoroDuration
          ? dailyPlan.lastSessionDuration
          : settings.pomodoroDuration
      );
    }
  // Only re-run when the session count changes, not on every render
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [todaySessions]);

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
        const remaining = Math.round((deadline - now) / 1000);
        setTimeLeft(remaining);
        setSessionLabel(stored.label);
        setRunning(true);
      } else {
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
        document.title = `${formatTime(prev - 1)} | Wick`;
        if (prev <= 1) {
          clearInterval(intervalRef.current!);
          setRunning(false);
          document.title = "Wick";
          const stored = localStorage.getItem(STORAGE_KEY);
          playCompletionSound();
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
          return totalSecondsRef.current;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(intervalRef.current!);
  }, [running]);

  function updateSettings(updates: Partial<TimerSettings>) {
    setSettings((prev) => ({ ...prev, ...updates }));
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(() => {
      fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
    }, 800);
  }

  function handleDurationChange(key: keyof TimerSettings, mins: number) {
    const secs = Math.max(1, Math.min(180, mins)) * 60;
    updateSettings({ [key]: secs } as Partial<TimerSettings>);
    // If this mode is currently active at full duration, update timeLeft immediately
    if (!running) {
      if (key === "pomodoroDuration" && mode === "Pomodoro" && timeLeft === settings.pomodoroDuration) {
        setTimeLeft(secs);
      } else if (key === "shortBreakDuration" && mode === "Short break" && timeLeft === settings.shortBreakDuration) {
        setTimeLeft(secs);
      } else if (key === "longBreakDuration" && mode === "Long break" && timeLeft === settings.longBreakDuration) {
        setTimeLeft(secs);
      }
    }
  }

  function handleStart() {
    const now = new Date();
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
    document.title = "Wick";
    setRunning(false);
  }

  function handleReset() {
    setTimeLeft(totalSeconds);
  }

  function handleModeChange(m: ModeLabel) {
    if (running) return;
    setMode(m);
    const newIsLast =
      m === "Pomodoro" &&
      dailyPlan.totalSessions > 0 &&
      todaySessions === dailyPlan.totalSessions - 1 &&
      dailyPlan.lastSessionDuration < settings.pomodoroDuration;
    if (m === "Pomodoro") {
      setTimeLeft(newIsLast ? dailyPlan.lastSessionDuration : settings.pomodoroDuration);
    } else if (m === "Short break") {
      setTimeLeft(settings.shortBreakDuration);
    } else if (m === "Long break") {
      setTimeLeft(settings.longBreakDuration);
    } else {
      setTimeLeft(customMinutes * 60);
    }
  }

  const progress = totalSeconds > 0 ? (totalSeconds - timeLeft) / totalSeconds : 0;
  const circumference = 2 * Math.PI * 90;

  return (
    <div className="flex flex-col items-center gap-6">
      {/* Mode tabs */}
      <div className="flex gap-2 bg-neutral-800 rounded-lg p-1">
        {(["Pomodoro", "Short break", "Long break", "Custom"] as ModeLabel[]).map((m) => (
          <button
            key={m}
            onClick={() => handleModeChange(m)}
            disabled={running}
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
              mode === m
                ? "bg-red-500 text-white"
                : "text-neutral-400 hover:text-white disabled:opacity-50"
            }`}
          >
            {m}
          </button>
        ))}
      </div>

      {/* Duration settings row */}
      {!running && (
        <div className="flex items-center gap-5 text-xs text-neutral-500">
          {(
            [
              { label: "pomo", key: "pomodoroDuration" },
              { label: "short", key: "shortBreakDuration" },
              { label: "long", key: "longBreakDuration" },
            ] as { label: string; key: keyof TimerSettings }[]
          ).map(({ label, key }) => (
            <div key={key} className="flex items-center gap-1">
              <span>{label}</span>
              <input
                type="number"
                min={1}
                max={180}
                value={Math.round(settings[key] / 60)}
                onChange={(e) => handleDurationChange(key, Number(e.target.value))}
                className="w-8 bg-transparent border-b border-neutral-700 text-neutral-300 text-xs text-center outline-none focus:border-neutral-400"
              />
              <span>m</span>
            </div>
          ))}
        </div>
      )}

      {/* Last-session badge */}
      {isLastSession && (
        <p className="text-xs text-amber-400">
          Final session · {Math.ceil(dailyPlan.lastSessionDuration / 60)}m to reach your goal
        </p>
      )}

      {/* Label input */}
      <input
        type="text"
        value={sessionLabel}
        onChange={(e) => setSessionLabel(e.target.value)}
        disabled={running}
        placeholder="Session label…"
        className="bg-neutral-800 border border-neutral-700 text-white rounded-lg px-4 py-2 text-sm w-48 text-center placeholder:text-neutral-500 disabled:opacity-50 disabled:cursor-default"
      />

      {/* Circular timer */}
      <div className="relative w-52 h-52 flex items-center justify-center">
        <svg className="absolute inset-0 -rotate-90" width="208" height="208">
          <circle cx="104" cy="104" r="90" fill="none" stroke="#262626" strokeWidth="8" />
          <circle
            cx="104"
            cy="104"
            r="90"
            fill="none"
            stroke={isLastSession ? "#f59e0b" : "#ef4444"}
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
      {mode === "Custom" && !running && (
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
