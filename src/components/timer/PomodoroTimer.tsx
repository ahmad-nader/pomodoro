"use client";
import { Fragment, useEffect, useRef, useState } from "react";
import { useTimer, useStopwatch } from "react-timer-hook";
import { Check, Pause, Play, RotateCcw, SkipForward } from "lucide-react";
import {
  formatTime,
  getModeDuration,
  computeProgress,
  getActiveMs,
  getRemainingMs,
  getExpiryFromNow,
  markPaused,
  markResumed,
  readStoredSession,
  writeStoredSession,
  clearStoredSession,
  type Mode,
} from "./timer.utils";
import TimerRing from "./TimerRing";
import { useRecordSession } from "@/hooks/use-record-session";
import { formatDuration } from "@/lib/utils";
import { formatTime as formatSeconds, playCompletionSound } from "@/lib/timer.utils";
import type { PomodoroTimerProps, StoredSession } from "@/types/timer.types";

interface ModeStyle {
  value: Mode;
  label: string;
  phase: string;
  idleStatus: string;
  /** Selected pill and primary button: dark enough for white text (WCAG AA). */
  solid: string;
  hoverText: string;
  ring: string;
  text: string;
  bar: string;
}

// Each mode has its own accent: red for focus, emerald for breaks, blue for stopwatch.
const MODE_OPTIONS: ModeStyle[] = [
  {
    value: "Pomodoro",
    label: "Pomodoro",
    phase: "Focus",
    idleStatus: "Recorded when it ends",
    solid: "bg-red-600 hover:bg-red-500",
    hoverText: "hover:text-red-300",
    ring: "stroke-red-500",
    text: "text-red-400",
    bar: "bg-red-500",
  },
  {
    value: "Short break",
    label: "Short",
    phase: "Short break",
    idleStatus: "Breaks aren’t recorded",
    solid: "bg-emerald-700 hover:bg-emerald-600",
    hoverText: "hover:text-emerald-300",
    ring: "stroke-emerald-500",
    text: "text-emerald-400",
    bar: "bg-emerald-500",
  },
  {
    value: "Long break",
    label: "Long",
    phase: "Long break",
    idleStatus: "Breaks aren’t recorded",
    solid: "bg-emerald-700 hover:bg-emerald-600",
    hoverText: "hover:text-emerald-300",
    ring: "stroke-emerald-500",
    text: "text-emerald-400",
    bar: "bg-emerald-500",
  },
  {
    value: "Stopwatch",
    label: "Stopwatch",
    phase: "Stopwatch",
    idleStatus: "Counts up · tick to save",
    solid: "bg-blue-600 hover:bg-blue-500",
    hoverText: "hover:text-blue-300",
    ring: "stroke-blue-500",
    text: "text-blue-400",
    bar: "bg-blue-500",
  },
];

const MAX_SESSION_DOTS = 12;
const DEFAULT_TITLE = "Wick";
// How often the timer hooks re-render. They compute time from the clock, so this only sets
// how soon a new second shows; 20ms re-rendered the whole timer 50 times a second.
const TICK_MS = 250;
const ICON_BUTTON =
  "flex h-12 w-12 items-center justify-center rounded-full border border-neutral-700 bg-neutral-800 text-neutral-300 transition-colors hover:bg-neutral-700 hover:text-white disabled:opacity-40 disabled:hover:bg-neutral-800";

interface Props extends PomodoroTimerProps {
  todaySeconds: number;
}

export default function PomodoroTimer({ initialSettings, todaySessions, dailyPlan, todaySeconds }: Props) {
  const { pomodoroDuration, dailyGoalMinutes } = initialSettings;
  const [mode, setMode] = useState<Mode>("Pomodoro");
  const sessionRef = useRef<StoredSession | null>(null);
  const recordSession = useRecordSession();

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
    recordSession.mutate({
      ...stored,
      durationSeconds: durationSecondsOverride ?? stored.durationSeconds,
    });
  }

  const time = new Date();
  time.setSeconds(time.getSeconds() + pomodoroDuration);
  const expiryTimestamp = time;
  const { totalSeconds, seconds, minutes, isRunning, pause, resume, restart } = useTimer({
    expiryTimestamp,
    // Reset the dial once a session ends: resuming an expired timer would expire it again on
    // the next tick and record the just-started session as finished.
    onExpire: () => {
      playCompletionSound();
      finishSession(sessionRef.current);
      restart(getExpiryFromNow(getModeDuration(mode, initialSettings)), false);
    },
    interval: TICK_MS,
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
  } = useStopwatch({ autoStart: false, interval: TICK_MS });

  // Mount: resume an in-progress session, or record one that finished while the tab was closed.
  // StoredSession doesn't carry which timer mode (Pomodoro/Short/Long) was active, so a resumed
  // non-stopwatch session keeps showing "Pomodoro" mode.
  useEffect(() => {
    const stored = readStoredSession();
    if (!stored) return;
    // Elapsed/remaining time excludes pauses, and a session saved while paused comes back paused.
    const wasRunning = !stored.pausedAt;
    if (stored.isStopwatch) {
      persistSession(stored);
      // localStorage is only readable client-side, so this sync-on-mount can't be a lazy useState initializer.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMode("Stopwatch");
      resetStopwatch(new Date(Date.now() + getActiveMs(stored)), wasRunning);
      return;
    }
    const remainingMs = getRemainingMs(stored);
    if (remainingMs > 0) {
      persistSession(stored);
      restart(new Date(Date.now() + remainingMs), wasRunning);
    } else {
      finishSession(stored);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Saved settings arrive as new props after router.refresh(), but the countdown lives inside
  // react-timer-hook and only reads a duration on restart, so sync it here. Only when idle:
  // a session in progress keeps the length it started with.
  const lastSettingsRef = useRef(initialSettings);
  useEffect(() => {
    const previous = lastSettingsRef.current;
    lastSettingsRef.current = initialSettings;
    if (mode === "Stopwatch" || sessionRef.current) return;
    const nextDuration = getModeDuration(mode, initialSettings);
    if (nextDuration === getModeDuration(mode, previous)) return;
    restart(getExpiryFromNow(nextDuration), false);
  }, [initialSettings, mode, restart]);

  function changeMode(next: Mode, durationSeconds: number) {
    clearSession();
    setMode(next);
    restart(getExpiryFromNow(durationSeconds), false);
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
      changeMode(next, getModeDuration(next, initialSettings));
    }
  }

  // Skipping never records the current session. A skipped Pomodoro goes to the break that
  // would follow it (long after every 4th session); a skipped break goes back to Pomodoro.
  function handleSkip() {
    const next: Mode =
      mode === "Pomodoro" ? ((todaySessions + 1) % 4 === 0 ? "Long break" : "Short break") : "Pomodoro";
    changeMode(next, getModeDuration(next, initialSettings));
  }

  function handleStartPause() {
    if (mode === "Stopwatch") {
      if (isStopwatchRunning) {
        pauseStopwatch();
        if (sessionRef.current) persistSession(markPaused(sessionRef.current));
        return;
      }
      if (sessionRef.current) {
        persistSession(markResumed(sessionRef.current));
      } else {
        persistSession({
          startedAt: new Date().toISOString(),
          durationSeconds: 0,
          label: "Focus",
          isFocus: true,
          isStopwatch: true,
        });
      }
      startStopwatch();
      return;
    }
    if (isRunning) {
      pause();
      if (sessionRef.current) persistSession(markPaused(sessionRef.current));
      return;
    }
    if (sessionRef.current) {
      persistSession(markResumed(sessionRef.current));
    } else {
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

  function handleReset() {
    clearSession();
    if (mode === "Stopwatch") {
      resetStopwatch(undefined, false);
    } else {
      restart(getExpiryFromNow(modeDuration), false);
    }
  }

  const style = MODE_OPTIONS.find((o) => o.value === mode) ?? MODE_OPTIONS[0];
  const isStopwatch = mode === "Stopwatch";
  const running = isStopwatch ? isStopwatchRunning : isRunning;
  const modeDuration = getModeDuration(mode, initialSettings);
  const progress = isStopwatch ? 1 : computeProgress(mode, modeDuration, totalSeconds);
  const started = isStopwatch ? stopwatchTotalSeconds > 0 : totalSeconds < modeDuration;

  const status = running
    ? isStopwatch
      ? "Running · tick to save"
      : "In progress"
    : started
      ? "Paused"
      : style.idleStatus;

  // Show the live time in the tab title so it's visible from other tabs.
  const titleTime = formatSeconds(isStopwatch ? stopwatchTotalSeconds : totalSeconds);
  const pageTitle = running || started
    ? `${running ? "" : "⏸ "}${titleTime} · ${style.phase} | ${DEFAULT_TITLE}`
    : DEFAULT_TITLE;
  useEffect(() => {
    document.title = pageTitle;
  }, [pageTitle]);
  useEffect(() => () => {
    document.title = DEFAULT_TITLE;
  }, []);

  const plannedSessions = dailyPlan.totalSessions;
  const goalReached = plannedSessions > 0 && todaySessions >= plannedSessions;
  const focusSummary = `${formatDuration(todaySeconds)} of ${formatDuration(dailyGoalMinutes * 60)} focused`;

  return (
    <div className="flex h-full flex-col items-center justify-between gap-3">
      <div className="flex items-center gap-1 rounded-xl border border-neutral-800 bg-neutral-950 p-1">
        {MODE_OPTIONS.map((option) => (
          <Fragment key={option.value}>
            {option.value === "Stopwatch" && <div aria-hidden className="mx-0.5 my-1.5 w-px self-stretch bg-neutral-700" />}
            <button
              type="button"
              onClick={() => handleModeSelect(option.value)}
              aria-pressed={mode === option.value}
              className={`min-h-10 rounded-lg px-3.5 text-[13px] font-medium transition-colors ${
                mode === option.value ? `${option.solid} text-white` : `text-neutral-400 ${option.hoverText}`
              }`}
            >
              {option.label}
            </button>
          </Fragment>
        ))}
      </div>

      {/* The ring fills whatever space is left; min-h keeps it readable on very short screens. */}
      <div className="flex min-h-40 w-full flex-1 items-center justify-center [container-type:size]">
        <TimerRing
          progress={progress}
          ringClassName={style.ring}
          label={style.phase}
          labelClassName={style.text}
          status={status}
          displayTime={
            isStopwatch ? formatTime(stopwatchMinutes, stopwatchSeconds) : formatTime(minutes, seconds)
          }
        />
      </div>

      <div className="flex flex-col items-center gap-2">
        {plannedSessions > 0 && plannedSessions <= MAX_SESSION_DOTS && (
          <div aria-hidden className="flex gap-1.5">
            {Array.from({ length: plannedSessions }).map((_, i) => (
              <span
                key={i}
                className={`h-2 w-2 rounded-full ${
                  i < todaySessions ? style.bar : i === todaySessions ? "bg-white" : "bg-neutral-700"
                }`}
              />
            ))}
          </div>
        )}
        <span className="text-center text-[13px] text-neutral-400">
          {plannedSessions === 0
            ? `${formatDuration(todaySeconds)} focused today`
            : goalReached
              ? `Daily goal reached · ${focusSummary}`
              : `Session ${todaySessions + 1} of ${plannedSessions} · ${focusSummary}`}
        </span>
      </div>

      <div className="flex items-center gap-3">
        <button type="button" onClick={handleReset} aria-label="Reset" title="Reset" className={ICON_BUTTON}>
          <RotateCcw size={20} aria-hidden />
        </button>
        <button
          type="button"
          onClick={handleStartPause}
          className={`flex h-12 min-w-36 items-center justify-center gap-2 rounded-full px-6 text-base font-semibold text-white transition-colors ${style.solid}`}
        >
          {running ? <Pause size={20} fill="currentColor" aria-hidden /> : <Play size={20} fill="currentColor" aria-hidden />}
          {running ? "Pause" : "Start"}
        </button>
        {isStopwatch ? (
          <button
            type="button"
            onClick={stopStopwatchAndRecord}
            disabled={stopwatchTotalSeconds === 0}
            aria-label="Finish and save session"
            title="Finish and save"
            className={ICON_BUTTON}
          >
            <Check size={20} strokeWidth={2.25} aria-hidden />
          </button>
        ) : (
          <button type="button" onClick={handleSkip} aria-label="Skip to next" title="Skip to next" className={ICON_BUTTON}>
            <SkipForward size={20} aria-hidden />
          </button>
        )}
      </div>

    </div>
  );
}
