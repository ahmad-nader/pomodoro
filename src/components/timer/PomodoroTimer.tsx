"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTimer, useStopwatch } from "react-timer-hook";
import {
  formatTime,
  getModeDuration,
  computeProgress,
  getElapsedMs,
  getDeadlineMs,
  readStoredSession,
  writeStoredSession,
  clearStoredSession,
  type Mode,
} from "./timer.utils";
import { recordSession } from "@/lib/timer.utils";
import TimerRing from "./TimerRing";
import type { PomodoroTimerProps, StoredSession } from "@/types/timer.types";

export default function PomodoroTimer(props: PomodoroTimerProps) {
  const { pomodoroDuration, dailyGoalMinutes } = props.initialSettings;
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("Pomodoro");
  const sessionRef = useRef<StoredSession | null>(null);

  function persistSession(stored: StoredSession) {
    sessionRef.current = stored;
    writeStoredSession(stored);
  }

  function clearSession() {
    sessionRef.current = null;
    clearStoredSession();
  }

  function finishSession(stored: StoredSession | null, durationSecondsOverride?: number) {
    clearSession();
    if (!stored || !stored.isFocus) return;
    recordSession({
      ...stored,
      durationSeconds: durationSecondsOverride ?? stored.durationSeconds,
    })
      .catch((err) => console.error("Failed to record session", err))
      .finally(() => router.refresh());
  }

  const time = new Date();
  time.setSeconds(time.getSeconds() + pomodoroDuration);
  const expiryTimestamp = time;
  const {
    totalSeconds,
    seconds,
    minutes,
    isRunning,
    start,
    pause,
    resume,
    restart,
  } = useTimer({
    expiryTimestamp,
    onExpire: () => finishSession(sessionRef.current),
    interval: 20,
    autoStart: false,
  });

  const {
    totalSeconds: stopwatchTotalSeconds,
    seconds: stopwatchSeconds,
    minutes: stopwatchMinutes,
    isRunning: isStopwatchRunning,
    start: startStopwatch,
    pause: pauseStopwatch,
    reset: resetStopwatch,
  } = useStopwatch({ autoStart: false, interval: 20 });

  // Mount: resume an in-progress session, or record one that finished while the tab was closed.
  // StoredSession doesn't carry which timer mode (Pomodoro/Short/Long) was active, so a resumed
  // non-stopwatch session keeps showing "Pomodoro" mode — matches useTimerSession.ts's own behavior.
  useEffect(() => {
    const stored = readStoredSession();
    if (!stored) return;
    if (stored.isStopwatch) {
      const elapsedMs = getElapsedMs(stored.startedAt);
      persistSession(stored);
      // localStorage is only readable client-side, so this sync-on-mount can't be a lazy useState initializer.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMode("Stopwatch");
      resetStopwatch(new Date(Date.now() + elapsedMs), true);
      return;
    }
    const deadlineMs = getDeadlineMs(stored.startedAt, stored.durationSeconds);
    if (deadlineMs > Date.now()) {
      persistSession(stored);
      restart(new Date(deadlineMs), true);
    } else {
      finishSession(stored);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function changeMode(next: Mode, durationSeconds: number) {
    clearSession();
    setMode(next);
    restart(new Date(Date.now() + durationSeconds * 1000), false);
  }

  function stopStopwatchAndRecord() {
    pauseStopwatch();
    finishSession(sessionRef.current, stopwatchTotalSeconds);
    resetStopwatch(undefined, false);
  }

  function handleModeSelect(next: Mode) {
    if (mode === "Stopwatch") {
      if (next === "Stopwatch") {
        clearSession();
        resetStopwatch(undefined, false);
      } else {
        stopStopwatchAndRecord();
      }
    }
    if (next === "Stopwatch") {
      setMode("Stopwatch");
    } else {
      changeMode(next, getModeDuration(next, props.initialSettings));
    }
  }

  const modeDuration = getModeDuration(mode, props.initialSettings);
  const progress = computeProgress(mode, modeDuration, totalSeconds);

  return (
    <div>
      <TimerRing
        ringColor="#ef4444"
        progress={progress}
        displayTime={
          mode === "Stopwatch"
            ? formatTime(stopwatchMinutes, stopwatchSeconds)
            : formatTime(minutes, seconds)
        }
      />
      <button
        onClick={() => {
          if (mode !== "Stopwatch") {
            if (isRunning) {
              pause();
            } else {
              if (!sessionRef.current) {
                persistSession({
                  startedAt: new Date().toISOString(),
                  durationSeconds: modeDuration,
                  label: "Focus",
                  isFocus: mode === "Pomodoro",
                  isStopwatch: false,
                });
              }
              resume();
            }
          } else {
            if (isStopwatchRunning) {
              pauseStopwatch();
            } else {
              if (!sessionRef.current) {
                persistSession({
                  startedAt: new Date().toISOString(),
                  durationSeconds: 0,
                  label: "Focus",
                  isFocus: true,
                  isStopwatch: true,
                });
              }
              startStopwatch();
            }
          }
        }}
      >
        {mode === "Stopwatch"
          ? isStopwatchRunning
            ? "Pause"
            : "Start"
          : isRunning
            ? "Pause"
            : "Start"}
      </button>
      <button
        onClick={() => {
          clearSession();
          if (mode === "Stopwatch") {
            resetStopwatch(undefined, false);
          } else {
            restart(new Date(Date.now() + modeDuration * 1000), false);
          }
        }}
      >
        Reset
      </button>
      <div>
        <button onClick={() => handleModeSelect("Pomodoro")}>Pomodoro</button>
        <button onClick={() => handleModeSelect("Short break")}>Short</button>
        <button onClick={() => handleModeSelect("Long break")}>Long</button>
        <button onClick={() => handleModeSelect("Stopwatch")}>Stopwatch</button>
      </div>
    </div>
  );
}
