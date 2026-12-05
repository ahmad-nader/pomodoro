import type { StoredSession, TimerSettings } from "@/types/timer.types";

export type Mode = "Pomodoro" | "Short break" | "Long break" | "Stopwatch";

const STORAGE_KEY = "pomodoro_session";

export function formatTime(minutes: number, seconds: number) {
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function getModeDuration(mode: Mode, settings: TimerSettings): number {
  switch (mode) {
    case "Pomodoro":
      return settings.pomodoroDuration;
    case "Short break":
      return settings.shortBreakDuration;
    case "Long break":
      return settings.longBreakDuration;
    case "Stopwatch":
      return 0;
  }
}

export function computeProgress(mode: Mode, modeDuration: number, totalSeconds: number): number {
  if (mode === "Stopwatch" || modeDuration <= 0) return 0;
  return (modeDuration - totalSeconds) / modeDuration;
}

export function getElapsedMs(startedAt: string): number {
  return Date.now() - new Date(startedAt).getTime();
}

export function getExpiryFromNow(seconds: number): Date {
  return new Date(Date.now() + seconds * 1000);
}

export function getDeadlineMs(startedAt: string, durationSeconds: number): number {
  return new Date(startedAt).getTime() + durationSeconds * 1000;
}

export function readStoredSession(): StoredSession | null {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as StoredSession;
  } catch {
    localStorage.removeItem(STORAGE_KEY);
    return null;
  }
}

export function writeStoredSession(stored: StoredSession) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
}

export function clearStoredSession() {
  localStorage.removeItem(STORAGE_KEY);
}
