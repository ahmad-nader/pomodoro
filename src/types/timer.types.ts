import type { DailyPlan } from "@/lib/plan";

export type ModeLabel = "Pomodoro" | "Short break" | "Long break" | "Custom" | "Stopwatch";

export interface TimerSettings {
  pomodoroDuration: number;
  shortBreakDuration: number;
  longBreakDuration: number;
  dailyGoalMinutes: number;
}

export interface StoredSession {
  startedAt: string;
  durationSeconds: number;
  label: string;
  isFocus: boolean;
  isStopwatch: boolean;
  /** Set while the timer is paused, so a reload neither counts the pause nor resumes it. */
  pausedAt?: string;
  /** Milliseconds spent in earlier, finished pauses. */
  pausedMs?: number;
}

export interface PomodoroTimerProps {
  initialSettings: TimerSettings;
  todaySessions: number;
  dailyPlan: DailyPlan;
}
