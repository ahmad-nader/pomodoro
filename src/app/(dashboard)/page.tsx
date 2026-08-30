import { requireAuth } from "@/lib/auth-helpers";
import { signOut } from "@/lib/auth";
import { getDashboardSettings, getDashboardStats, getTodayTasks } from "@/lib/dashboard-data";
import PomodoroTimer from "@/components/timer/PomodoroTimer";
import Heatmap from "@/components/dashboard/Heatmap";
import StatsCards from "@/components/dashboard/StatsCards";
import Tasks from "@/components/tasks/Tasks";

export default async function DashboardPage() {
  const session = await requireAuth();
  const userId = session.user!.id!;

  const [{ userSettings, dailyPlan }, { serializedStats, todaySessionCount, streak, totalSeconds }, serializedTasks] =
    await Promise.all([
      getDashboardSettings(userId),
      getDashboardStats(userId),
      getTodayTasks(userId),
    ]);

  return (
    <div className="h-screen flex flex-col bg-neutral-950 text-white overflow-hidden">
      <header className="border-b border-neutral-800 px-6 py-3 flex items-center justify-between shrink-0">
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

      <main className="flex-1 min-h-0 max-w-6xl w-full mx-auto px-6 py-4">
        <div className="grid grid-cols-[2fr_3fr] gap-4 h-full min-h-0">
          {/* Left — Timer */}
          <section className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5 flex flex-col min-h-0 overflow-y-auto">
            <PomodoroTimer
              initialSettings={{
                pomodoroDuration: userSettings.pomodoroDuration,
                shortBreakDuration: userSettings.shortBreakDuration,
                longBreakDuration: userSettings.longBreakDuration,
                dailyGoalMinutes: userSettings.dailyGoalMinutes,
              }}
              todaySessions={todaySessionCount}
              dailyPlan={dailyPlan}
            />
          </section>

          {/* Right — Stats, Tasks, Heatmap stacked */}
          <div className="flex flex-col gap-3 min-h-0">
            <StatsCards
              streak={streak}
              totalSeconds={totalSeconds}
              todaySessions={todaySessionCount}
              dailyGoalMinutes={userSettings.dailyGoalMinutes}
              dailyPlan={dailyPlan}
            />
            <Tasks initialTasks={serializedTasks} />
            <section className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4 shrink-0">
              <Heatmap stats={serializedStats} />
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
