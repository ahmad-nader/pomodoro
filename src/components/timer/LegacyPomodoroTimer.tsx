"use client";

import { useEffect, useState } from "react";
import SettingsForm from "@/components/settings/SettingsForm";
import TimerRing from "./TimerRing";
import type { ModeLabel, PomodoroTimerProps } from "@/types/timer.types";
import { useTimerSession } from "./useTimerSession";

export default function LegacyPomodoroTimer(props: PomodoroTimerProps) {
  const s = props.initialSettings;
  const { dailyPlan } = props;
  const {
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
  } = useTimerSession(props);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const pomodoroModes = [
            { m: "Pomodoro" as ModeLabel, label: "Pomodoro" },
            { m: "Short break" as ModeLabel, label: "Short" },
            { m: "Long break" as ModeLabel, label: "Long" },
          ]

  return (
    <div className="flex flex-col items-center w-full flex-1">
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1 bg-neutral-800 rounded-lg p-1">
          {pomodoroModes.map(({ m, label }) => (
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

          <div className="w-px bg-neutral-700 self-stretch my-0.5" />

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

      <div className="flex flex-col items-center gap-3 flex-1 justify-center">

      {isLastSession && (
        <p className="text-xs text-amber-400">
          Final session · {Math.ceil(dailyPlan.lastSessionDuration / 60)}m to reach your goal
        </p>
      )}
      {mode === "Stopwatch" && !running && elapsed === 0 && (
        <p className="text-xs text-blue-400">Counts up · stop when you&apos;re done to record</p>
      )}

      <input
        type="text"
        value={sessionLabel}
        onChange={(e) => setSessionLabel(e.target.value)}
        disabled={running}
        placeholder="Session label…"
        className="bg-neutral-800 border border-neutral-700 text-white rounded-lg px-4 py-1.5 text-sm w-44 text-center placeholder:text-neutral-500 disabled:opacity-50 disabled:cursor-default"
      />

      <TimerRing
        progress={progress}
        displayTime={displayTime}
        ringClassName={
          ringColor === "#3b82f6" ? "stroke-blue-500" : ringColor === "#f59e0b" ? "stroke-amber-500" : "stroke-red-500"
        }
        label=""
        labelClassName=""
        status=""
      />

      {mode === "Custom" && !running && (
        <div className="flex items-center gap-2">
          <input
            type="number"
            min={1}
            max={180}
            value={customMinutes}
            onChange={(e) => handleCustomMinutesChange(Number(e.target.value))}
            className="w-20 bg-neutral-800 border border-neutral-700 text-white rounded-lg px-3 py-1.5 text-sm text-center"
          />
          <span className="text-neutral-400 text-sm">minutes</span>
        </div>
      )}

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

      </div>

    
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
