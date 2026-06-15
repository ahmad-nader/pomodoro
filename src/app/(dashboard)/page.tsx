import { requireAuth } from "@/lib/auth-helpers";
import { signOut } from "@/lib/auth";
import { db } from "@/lib/db";
import { calculateDailyPlan } from "@/lib/plan";
import PomodoroTimer from "@/components/timer/PomodoroTimer";
import Heatmap from "@/components/dashboard/Heatmap";
import StatsCards from "@/components/dashboard/StatsCards";
import Tasks from "@/components/tasks/Tasks";

const SETTING_DEFAULTS = {
  pomodoroDuration: 1500,
  shortBreakDuration: 300,
  longBreakDuration: 900,
  dailyGoalMinutes: 480,
};

export default async function DashboardPage() {
  const session = await requireAuth();
  const userId = session.user!.id!;

  // Fetch user settings (fall back to defaults for new users)
  const rawSettings = await db.userSettings.findUnique({ where: { userId } });
  const userSettings = rawSettings ?? SETTING_DEFAULTS;

  const dailyPlan = calculateDailyPlan(
    userSettings.dailyGoalMinutes,
    userSettings.pomodoroDuration,
    userSettings.shortBreakDuration,
    userSettings.longBreakDuration,
  );

  // Fetch 90 days of stats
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

  const totalSeconds = stats.reduce((sum, s) => sum + s.totalSeconds, 0);

  const serializedStats = stats.map((s) => ({
    date: s.date.toISOString(),
    totalSeconds: s.totalSeconds,
    sessionCount: s.sessionCount,
  }));

  // Fetch today's tasks
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const rawTasks = await db.task.findMany({
    where: { userId, createdAt: { gte: today, lt: tomorrow } },
    orderBy: { createdAt: "asc" },
  });
  const serializedTasks = rawTasks.map((t) => ({
    ...t,
    createdAt: t.createdAt.toISOString(),
  }));

  return (
    <div className="min-h-screen bg-neutral-950 text-white">
      <header className="border-b border-neutral-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xl">🕯️</span>
          <span className="font-semibold">Wick</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm text-neutral-400">{session.user?.name}</span>
          <form
            action={async () => {
              "use server";
              await signOut({ redirectTo: "/login" });
            }}
          >
            <button type="submit" className="text-sm text-neutral-400 hover:text-white transition-colors">
              Sign out
            </button>
          </form>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-10 flex flex-col gap-8">
        {/* Top: two-column grid */}
        <div className="grid grid-cols-[2fr_3fr] gap-6">
          {/* Left — Timer */}
          <section className="bg-neutral-900 border border-neutral-800 rounded-2xl p-8 flex flex-col items-center">
            <PomodoroTimer
              initialSettings={{
                pomodoroDuration: userSettings.pomodoroDuration,
                shortBreakDuration: userSettings.shortBreakDuration,
                longBreakDuration: userSettings.longBreakDuration,
              }}
              todaySessions={todayStat?.sessionCount ?? 0}
              dailyPlan={dailyPlan}
            />
          </section>

          {/* Right — Stats auto-height, Tasks fills the rest */}
          <div className="grid grid-rows-[auto_1fr] gap-6">
            <StatsCards
              streak={streak}
              totalSeconds={totalSeconds}
              todaySessions={todayStat?.sessionCount ?? 0}
              dailyGoalMinutes={userSettings.dailyGoalMinutes}
              dailyPlan={dailyPlan}
            />
            <Tasks initialTasks={serializedTasks} />
          </div>
        </div>

        {/* Bottom — Heatmap */}
        <section className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6">
          <Heatmap stats={serializedStats} />
        </section>
      </main>
    </div>
  );
}
