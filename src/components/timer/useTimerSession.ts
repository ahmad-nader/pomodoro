"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { ModeLabel, PomodoroTimerProps, StoredSession } from "@/types/timer.types";
import { formatTime, playCompletionSound, recordSession } from "@/lib/timer.utils";

const STORAGE_KEY = "pomodoro_session";

export function useTimerSession({ initialSettings, todaySessions, dailyPlan }: PomodoroTimerProps) {
  const s = initialSettings;
  const [mode, setMode] = useState<ModeLabel>("Pomodoro");
  const [customMinutes, setCustomMinutes] = useState(30);
  const [timeLeft, setTimeLeft] = useState(s.pomodoroDuration);
  const [elapsed, setElapsed] = useState(0);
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

  function handleCustomMinutesChange(minutes: number) {
    setCustomMinutes(minutes);
    setTimeLeft(minutes * 60);
  }

  const progress =
    mode === "Stopwatch"
      ? s.pomodoroDuration > 0 ? (elapsed % s.pomodoroDuration) / s.pomodoroDuration : 0
      : totalSeconds > 0 ? (totalSeconds - timeLeft) / totalSeconds : 0;
  const ringColor = mode === "Stopwatch" ? "#3b82f6" : isLastSession ? "#f59e0b" : "#ef4444";
  const displayTime = mode === "Stopwatch" ? formatTime(elapsed) : formatTime(timeLeft);

  return {
    mode,
    customMinutes,
    timeLeft,
    elapsed,
    running,
    sessionLabel,
    setSessionLabel,
    isLastSession,
    totalSeconds,
    progress,
    ringColor,
    displayTime,
    handleStart,
    handleStop,
    handleStopStopwatch,
    handleReset,
    handleModeChange,
    handleCustomMinutesChange,
  };
}
