import { db } from "@/lib/db";
import { calculateDailyPlan, type DailyPlan } from "@/lib/plan";
import type { TaskItem } from "@/types/task.types";

export const SETTING_DEFAULTS = {
  pomodoroDuration: 1500,
  shortBreakDuration: 300,
  longBreakDuration: 900,
  dailyGoalMinutes: 480,
};

export interface DashboardSettings {
  pomodoroDuration: number;
  shortBreakDuration: number;
  longBreakDuration: number;
  dailyGoalMinutes: number;
}

export async function getDashboardSettings(
  userId: string,
): Promise<{ userSettings: DashboardSettings; dailyPlan: DailyPlan }> {
  const rawSettings = await db.userSettings.findUnique({ where: { userId } });
  const userSettings = rawSettings ?? SETTING_DEFAULTS;

  const dailyPlan = calculateDailyPlan(
    userSettings.dailyGoalMinutes,
    userSettings.pomodoroDuration,
    userSettings.shortBreakDuration,
    userSettings.longBreakDuration,
  );

  return { userSettings, dailyPlan };
}

export interface DayStat {
  date: string;
  totalSeconds: number;
  sessionCount: number;
}

export interface WeekDay {
  date: string;
  label: string;
  active: boolean;
  isToday: boolean;
}

export async function getDashboardStats(userId: string): Promise<{
  serializedStats: DayStat[];
  todaySessionCount: number;
  todaySeconds: number;
  streak: number;
  totalSeconds: number;
  lastSevenDays: WeekDay[];
}> {
  const since = new Date();
  since.setDate(since.getDate() - 90);
  since.setHours(0, 0, 0, 0);

  const stats = await db.dailyStats.findMany({
    where: { userId, date: { gte: since } },
    orderBy: { date: "asc" },
    select: { date: true, totalSeconds: true, sessionCount: true },
  });

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayKey = today.toISOString().split("T")[0];
  const todayStat = stats.find((s) => s.date.toISOString().split("T")[0] === todayKey);

  // Compute streak
  const statsByDate = new Map(stats.map((s) => [s.date.toISOString().split("T")[0], s]));
  let streak = 0;
  const cursor = new Date(today);
  while (true) {
    const key = cursor.toISOString().split("T")[0];
    const day = statsByDate.get(key);
    if (!day || day.sessionCount === 0) break;
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }

  const lastSevenDays: WeekDay[] = [];
  for (let i = 6; i >= 0; i--) {
    const day = new Date(today);
    day.setDate(day.getDate() - i);
    const key = day.toISOString().split("T")[0];
    lastSevenDays.push({
      date: key,
      label: day.toLocaleDateString("en-US", { weekday: "narrow" }),
      active: (statsByDate.get(key)?.sessionCount ?? 0) > 0,
      isToday: i === 0,
    });
  }

  const totalSeconds = stats.reduce((sum, s) => sum + s.totalSeconds, 0);

  const serializedStats = stats.map((s) => ({
    date: s.date.toISOString(),
    totalSeconds: s.totalSeconds,
    sessionCount: s.sessionCount,
  }));

  return {
    serializedStats,
    todaySessionCount: todayStat?.sessionCount ?? 0,
    todaySeconds: todayStat?.totalSeconds ?? 0,
    streak,
    totalSeconds,
    lastSevenDays,
  };
}

export async function getTodayTasks(userId: string): Promise<TaskItem[]> {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const rawTasks = await db.task.findMany({
    where: { userId, createdAt: { gte: today, lt: tomorrow } },
    orderBy: { createdAt: "asc" },
  });

  return rawTasks.map((t) => ({
    ...t,
    createdAt: t.createdAt.toISOString(),
  }));
}
