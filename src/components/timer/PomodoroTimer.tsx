"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { DailyPlan } from "@/lib/plan";
import SettingsForm from "@/components/settings/SettingsForm";

const STORAGE_KEY = "pomodoro_session";

type ModeLabel = "Pomodoro" | "Short break" | "Long break" | "Custom" | "Stopwatch";

export interface TimerSettings {
  pomodoroDuration: number;
  shortBreakDuration: number;
  longBreakDuration: number;
  dailyGoalMinutes: number;
}

interface StoredSession {
  startedAt: string;
  durationSeconds: number;
  label: string;
  isFocus: boolean;
  isStopwatch: boolean;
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
  const m = Math.floor(Math.abs(seconds) / 60);
  const s = Math.abs(seconds) % 60;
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
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const [sessionLabel, setSessionLabel] = useState("Focus");
  const [settingsOpen, setSettingsOpen] = useState(false);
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
    mode === "Stopwatch" ? s.pomodoroDuration :
    s.longBreakDuration;

  totalSecondsRef.current = totalSeconds;

  // Sync timeLeft when settings change (after modal save + router.refresh)
  useEffect(() => {
    if (running || mode === "Stopwatch") return;
    if (mode === "Pomodoro") {
      const newIsLast =
        dailyPlan.totalSessions > 0 &&
        todaySessions === dailyPlan.totalSessions - 1 &&
        dailyPlan.lastSessionDuration < s.pomodoroDuration;
      setTimeLeft(newIsLast ? dailyPlan.lastSessionDuration : s.pomodoroDuration);
    } else if (mode === "Short break") {
      setTimeLeft(s.shortBreakDuration);
    } else if (mode === "Long break") {
      setTimeLeft(s.longBreakDuration);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.pomodoroDuration, s.shortBreakDuration, s.longBreakDuration]);

  // Sync timeLeft when todaySessions updates (last-session shortening)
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

  // Mount: check localStorage for an in-progress or missed session
  useEffect(() => {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    try {
      const stored: StoredSession = JSON.parse(raw);
      if (stored.isStopwatch) {
        const el = Math.round((Date.now() - new Date(stored.startedAt).getTime()) / 1000);
        setElapsed(el);
        setMode("Stopwatch");
        setSessionLabel(stored.label);
        setRunning(true);
      } else {
        const deadline = new Date(stored.startedAt).getTime() + stored.durationSeconds * 1000;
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
      }
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
  }, []);

  // Countdown / stopwatch interval
  useEffect(() => {
    if (!running) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }

    if (mode === "Stopwatch") {
      intervalRef.current = setInterval(() => {
        setElapsed((prev) => {
          document.title = `${formatTime(prev + 1)} | Wick`;
          return prev + 1;
        });
      }, 1000);
    } else {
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
    }

    return () => clearInterval(intervalRef.current!);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, mode]);

  // Escape key to close settings modal
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setSettingsOpen(false);
    }
    if (settingsOpen) {
      document.addEventListener("keydown", onKey);
      return () => document.removeEventListener("keydown", onKey);
    }
  }, [settingsOpen]);

  function handleStart() {
    const stored: StoredSession = {
      startedAt: new Date().toISOString(),
      durationSeconds: mode === "Stopwatch" ? 0 : timeLeft,
      label: sessionLabel,
      isFocus: mode === "Pomodoro" || mode === "Custom" || mode === "Stopwatch",
      isStopwatch: mode === "Stopwatch",
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
    setRunning(true);
  }

  function handleStop() {
    localStorage.removeItem(STORAGE_KEY);
    document.title = "Wick";
    setRunning(false);
  }

  function handleStopStopwatch() {
    setRunning(false);
    document.title = "Wick";
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw && elapsed > 0) {
      try {
        const stored = JSON.parse(raw) as StoredSession;
        recordSession({ ...stored, durationSeconds: elapsed }).finally(() => {
          localStorage.removeItem(STORAGE_KEY);
          router.refresh();
        });
      } catch {
        localStorage.removeItem(STORAGE_KEY);
      }
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
    setElapsed(0);
  }

  function handleReset() {
    setTimeLeft(totalSeconds);
  }

  function handleModeChange(m: ModeLabel) {
    if (running) return;
    setMode(m);
    if (m === "Pomodoro") {
      const newIsLast =
        dailyPlan.totalSessions > 0 &&
        todaySessions === dailyPlan.totalSessions - 1 &&
        dailyPlan.lastSessionDuration < s.pomodoroDuration;
      setTimeLeft(newIsLast ? dailyPlan.lastSessionDuration : s.pomodoroDuration);
    } else if (m === "Short break") {
      setTimeLeft(s.shortBreakDuration);
    } else if (m === "Long break") {
      setTimeLeft(s.longBreakDuration);
    } else if (m === "Custom") {
      setTimeLeft(customMinutes * 60);
    } else {
      setElapsed(0);
    }
  }

  const progress =
    mode === "Stopwatch"
      ? s.pomodoroDuration > 0 ? (elapsed % s.pomodoroDuration) / s.pomodoroDuration : 0
      : totalSeconds > 0 ? (totalSeconds - timeLeft) / totalSeconds : 0;
  const circumference = 2 * Math.PI * 76;
  const ringColor = mode === "Stopwatch" ? "#3b82f6" : isLastSession ? "#f59e0b" : "#ef4444";
  const displayTime = mode === "Stopwatch" ? formatTime(elapsed) : formatTime(timeLeft);

  return (
    <div className="flex flex-col items-center w-full flex-1">
      {/* Mode tabs + settings gear — pinned to top */}
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1 bg-neutral-800 rounded-lg p-1">
          {/* Pomodoro suite */}
          {([
            { m: "Pomodoro" as ModeLabel, label: "Pomodoro" },
            { m: "Short break" as ModeLabel, label: "Short" },
            { m: "Long break" as ModeLabel, label: "Long" },
          ]).map(({ m, label }) => (
            <button
              key={m}
              onClick={() => handleModeChange(m)}
              disabled={running}
              className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                mode === m ? "bg-red-500 text-white" : "text-neutral-400 hover:text-white disabled:opacity-50"
              }`}
            >
              {label}
            </button>
          ))}

          {/* Separator */}
          <div className="w-px bg-neutral-700 self-stretch my-0.5" />

          {/* Freeform modes */}
          <button
            onClick={() => handleModeChange("Custom")}
            disabled={running}
            className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
              mode === "Custom" ? "bg-red-500 text-white" : "text-neutral-400 hover:text-white disabled:opacity-50"
            }`}
          >
            Custom
          </button>
          <button
            onClick={() => handleModeChange("Stopwatch")}
            disabled={running}
            title="Stopwatch"
            className={`p-1.5 rounded-md transition-colors ${
              mode === "Stopwatch" ? "bg-blue-500 text-white" : "text-neutral-400 hover:text-white disabled:opacity-50"
            }`}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="13" r="8" />
              <path d="M12 9v4l2 2" />
              <path d="M9 3h6M12 3v2" />
            </svg>
          </button>
        </div>

        {/* Settings gear */}
        <button
          onClick={() => setSettingsOpen(true)}
          className="p-1.5 text-neutral-500 hover:text-neutral-200 transition-colors rounded-md hover:bg-neutral-800 shrink-0"
          title="Timer settings"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
        </button>
      </div>

      {/* Everything below tabs — vertically centered in remaining space */}
      <div className="flex flex-col items-center gap-3 flex-1 justify-center">

      {/* Contextual hints */}
      {isLastSession && (
        <p className="text-xs text-amber-400">
          Final session · {Math.ceil(dailyPlan.lastSessionDuration / 60)}m to reach your goal
        </p>
      )}
      {mode === "Stopwatch" && !running && elapsed === 0 && (
        <p className="text-xs text-blue-400">Counts up · stop when you&apos;re done to record</p>
      )}

      {/* Label input */}
      <input
        type="text"
        value={sessionLabel}
        onChange={(e) => setSessionLabel(e.target.value)}
        disabled={running}
        placeholder="Session label…"
        className="bg-neutral-800 border border-neutral-700 text-white rounded-lg px-4 py-1.5 text-sm w-44 text-center placeholder:text-neutral-500 disabled:opacity-50 disabled:cursor-default"
      />

      {/* Circular timer */}
      <div className="relative w-44 h-44 flex items-center justify-center">
        <svg className="absolute inset-0 -rotate-90" width="176" height="176">
          <circle cx="88" cy="88" r="76" fill="none" stroke="#262626" strokeWidth="7" />
          <circle
            cx="88"
            cy="88"
            r="76"
            fill="none"
            stroke={ringColor}
            strokeWidth="7"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - progress)}
            strokeLinecap="round"
            className="transition-all duration-1000"
          />
        </svg>
        <span className="text-4xl font-mono font-bold text-white tabular-nums">
          {displayTime}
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
        mode === "Stopwatch" ? (
          <button
            onClick={handleStopStopwatch}
            className="bg-blue-600 hover:bg-blue-500 text-white font-semibold px-7 py-2.5 rounded-xl transition-colors"
          >
            Stop
          </button>
        ) : (
          <button
            onClick={handleStop}
            className="bg-neutral-700 hover:bg-neutral-600 text-white font-semibold px-7 py-2.5 rounded-xl transition-colors"
          >
            Stop
          </button>
        )
      ) : mode !== "Stopwatch" && timeLeft > 0 && timeLeft < totalSeconds ? (
        <div className="flex gap-3">
          <button
            onClick={handleStart}
            className="bg-red-500 hover:bg-red-400 text-white font-semibold px-7 py-2.5 rounded-xl transition-colors"
          >
            Resume
          </button>
          <button
            onClick={handleReset}
            className="bg-neutral-700 hover:bg-neutral-600 text-white font-semibold px-5 py-2.5 rounded-xl transition-colors"
          >
            Reset
          </button>
        </div>
      ) : (
        <button
          onClick={handleStart}
          className={`font-semibold px-7 py-2.5 rounded-xl transition-colors text-white ${
            mode === "Stopwatch" ? "bg-blue-600 hover:bg-blue-500" : "bg-red-500 hover:bg-red-400"
          }`}
        >
          Start
        </button>
      )}

      </div>{/* end centered block */}

      {/* Settings modal */}
      {settingsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSettingsOpen(false);
          }}
        >
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-8 w-full max-w-sm mx-4">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-semibold text-white">Timer settings</h2>
              <button
                onClick={() => setSettingsOpen(false)}
                className="text-neutral-500 hover:text-neutral-200 transition-colors"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
            <SettingsForm
              initialSettings={s}
              onSave={() => setSettingsOpen(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
