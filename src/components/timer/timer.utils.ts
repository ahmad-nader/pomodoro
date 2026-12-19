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

/** Time the session has actually run: wall-clock time since start, minus every pause. */
export function getActiveMs(stored: StoredSession): number {
  const until = stored.pausedAt ? new Date(stored.pausedAt).getTime() : Date.now();
  return until - new Date(stored.startedAt).getTime() - (stored.pausedMs ?? 0);
}

export function getRemainingMs(stored: StoredSession): number {
  return stored.durationSeconds * 1000 - getActiveMs(stored);
}

export function markPaused(stored: StoredSession): StoredSession {
  return stored.pausedAt ? stored : { ...stored, pausedAt: new Date().toISOString() };
}

export function markResumed(stored: StoredSession): StoredSession {
  if (!stored.pausedAt) return stored;
  const pauseMs = Date.now() - new Date(stored.pausedAt).getTime();
  return { ...stored, pausedAt: undefined, pausedMs: (stored.pausedMs ?? 0) + pauseMs };
}

export function getExpiryFromNow(seconds: number): Date {
  return new Date(Date.now() + seconds * 1000);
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
