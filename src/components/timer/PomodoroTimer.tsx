"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { DailyPlan } from "@/lib/plan";

const STORAGE_KEY = "pomodoro_session";

type ModeLabel = "Pomodoro" | "Short break" | "Long break" | "Custom";

export interface TimerSettings {
  pomodoroDuration: number;
  shortBreakDuration: number;
  longBreakDuration: number;
}

interface StoredSession {
  startedAt: string;
  durationSeconds: number;
  label: string;
  isFocus: boolean;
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
  const s = initialSettings;
  const [mode, setMode] = useState<ModeLabel>("Pomodoro");
  const [customMinutes, setCustomMinutes] = useState(30);
  const [timeLeft, setTimeLeft] = useState(s.pomodoroDuration);
  const [running, setRunning] = useState(false);
  const [sessionLabel, setSessionLabel] = useState("Focus");
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const totalSecondsRef = useRef(s.pomodoroDuration);
  const router = useRouter();

  const isLastSession =
    !running &&
    mode === "Pomodoro" &&
    dailyPlan.totalSessions > 0 &&
    todaySessions === dailyPlan.totalSessions - 1 &&
    dailyPlan.lastSessionDuration < s.pomodoroDuration;

  const totalSeconds =
    mode === "Custom" ? customMinutes * 60 :
    mode === "Pomodoro" ? (isLastSession ? dailyPlan.lastSessionDuration : s.pomodoroDuration) :
    mode === "Short break" ? s.shortBreakDuration :
    s.longBreakDuration;

  totalSecondsRef.current = totalSeconds;

  // Sync timeLeft when todaySessions updates (after router.refresh post-session)
  // so the last-session shortening takes effect without a mode switch.
  useEffect(() => {
    if (running || mode !== "Pomodoro") return;
    if (timeLeft === s.pomodoroDuration || timeLeft === dailyPlan.lastSessionDuration) {
      setTimeLeft(
        todaySessions === dailyPlan.totalSessions - 1 &&
        dailyPlan.lastSessionDuration < s.pomodoroDuration
          ? dailyPlan.lastSessionDuration
          : s.pomodoroDuration
      );
    }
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
        if (stored.isFocus) {
          recordSession(stored).finally(() => localStorage.removeItem(STORAGE_KEY));
        } else {
          localStorage.removeItem(STORAGE_KEY);
        }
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
              const parsed = JSON.parse(stored) as StoredSession;
              if (parsed.isFocus) {
                recordSession(parsed).finally(() => {
                  localStorage.removeItem(STORAGE_KEY);
                  router.refresh();
                });
              } else {
                localStorage.removeItem(STORAGE_KEY);
              }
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

  function handleStart() {
    const now = new Date();
    const stored: StoredSession = {
      startedAt: now.toISOString(),
      durationSeconds: timeLeft,
      label: sessionLabel,
      isFocus: mode === "Pomodoro" || mode === "Custom",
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
      dailyPlan.lastSessionDuration < s.pomodoroDuration;
    if (m === "Pomodoro") {
      setTimeLeft(newIsLast ? dailyPlan.lastSessionDuration : s.pomodoroDuration);
    } else if (m === "Short break") {
      setTimeLeft(s.shortBreakDuration);
    } else if (m === "Long break") {
      setTimeLeft(s.longBreakDuration);
    } else {
      setTimeLeft(customMinutes * 60);
    }
  }

  const progress = totalSeconds > 0 ? (totalSeconds - timeLeft) / totalSeconds : 0;
  const circumference = 2 * Math.PI * 90;

  return (
    <div className="flex flex-col items-center gap-6">
      {/* Mode tabs + settings gear */}
      <div className="flex items-center gap-2">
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
        <Link
          href="/settings"
          className="p-1.5 text-neutral-500 hover:text-neutral-200 transition-colors rounded-md hover:bg-neutral-800"
          title="Timer settings"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
        </Link>
      </div>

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
