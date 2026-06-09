export interface DailyPlan {
  totalSessions: number;
  lastSessionDuration: number; // seconds; equals pomodoroDuration when no partial
}

export function calculateDailyPlan(
  goalMinutes: number,
  pomodoroDuration: number,
  shortBreakDuration: number,
  longBreakDuration: number,
): DailyPlan {
  const totalSeconds = goalMinutes * 60;
  let elapsed = 0;
  let sessions = 0;

  while (elapsed < totalSeconds) {
    if (sessions > 0) {
      // Long break after every 4th session, short break otherwise
      const breakDuration = sessions % 4 === 0 ? longBreakDuration : shortBreakDuration;
      elapsed += breakDuration;
      if (elapsed >= totalSeconds) break;
    }

    const remaining = totalSeconds - elapsed;
    if (remaining >= pomodoroDuration) {
      elapsed += pomodoroDuration;
      sessions++;
    } else {
      sessions++;
      return { totalSessions: sessions, lastSessionDuration: remaining };
    }
  }

  return { totalSessions: Math.max(1, sessions), lastSessionDuration: pomodoroDuration };
}
