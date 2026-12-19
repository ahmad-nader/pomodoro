import { User } from "lucide-react";
import { requireAuth } from "@/lib/auth-helpers";
import { signOut } from "@/lib/auth";
import { getDashboardSettings, getDashboardStats, getTodayTasks } from "@/lib/dashboard-data";
import PomodoroTimer from "@/components/timer/PomodoroTimer";
import Heatmap from "@/components/dashboard/Heatmap";
import StatsCards from "@/components/dashboard/StatsCards";
import Tasks from "@/components/tasks/Tasks";
import SettingsDialog from "@/components/settings/SettingsDialog";
import WickLogo from "@/components/ui/WickLogo";

export default async function DashboardPage() {
  const session = await requireAuth();
  const userId = session.user!.id!;

  const [{ userSettings, dailyPlan }, stats, serializedTasks] = await Promise.all([
    getDashboardSettings(userId),
    getDashboardStats(userId),
    getTodayTasks(userId),
  ]);

  const settings = {
    pomodoroDuration: userSettings.pomodoroDuration,
    shortBreakDuration: userSettings.shortBreakDuration,
    longBreakDuration: userSettings.longBreakDuration,
    dailyGoalMinutes: userSettings.dailyGoalMinutes,
  };

  return (
    <div className="flex min-h-screen flex-col bg-neutral-950 text-white lg:h-screen lg:overflow-hidden">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-4 border-b border-neutral-800 px-6 py-3">
        <div className="flex items-center gap-2.5">
          <WickLogo />
          <span className="font-semibold">Wick</span>
        </div>
        <div className="flex items-center gap-2">
          <SettingsDialog settings={settings} />
          <div aria-hidden className="h-6 w-px bg-neutral-800" />
          <div className="flex items-center gap-2.5 pl-1">
            {session.user?.image ? (
              // eslint-disable-next-line @next/next/no-img-element -- remote avatar; next/image would need remotePatterns config
              <img src={session.user.image} alt="" className="h-8 w-8 rounded-full" />
            ) : (
              <span aria-hidden className="flex h-8 w-8 items-center justify-center rounded-full bg-neutral-800 text-neutral-400">
                <User size={18} />
              </span>
            )}
            <span className="hidden text-sm text-neutral-300 sm:inline">{session.user?.name}</span>
          </div>
          <form
            action={async () => {
              "use server";
              await signOut({ redirectTo: "/login" });
            }}
          >
            <button
              type="submit"
              className="rounded-lg px-2 py-2.5 text-sm text-neutral-400 transition-colors hover:text-white"
            >
              Sign out
            </button>
          </form>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-6xl min-h-0 flex-1 gap-4 p-4 sm:p-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="flex min-h-0 min-w-0 flex-col gap-4">
          <section
            aria-label="Timer"
            className="rounded-2xl border border-neutral-800 bg-neutral-900 p-5 lg:min-h-0 lg:flex-1 lg:overflow-y-auto"
          >
            <PomodoroTimer
              initialSettings={settings}
              todaySessions={stats.todaySessionCount}
              todaySeconds={stats.todaySeconds}
              dailyPlan={dailyPlan}
            />
          </section>
          <Heatmap stats={stats.serializedStats} today={stats.todayKey} />
        </div>

        <div className="flex min-h-0 min-w-0 flex-col gap-4 lg:overflow-y-auto">
          <StatsCards
            streak={stats.streak}
            totalSeconds={stats.totalSeconds}
            todaySessions={stats.todaySessionCount}
            todaySeconds={stats.todaySeconds}
            dailyGoalMinutes={settings.dailyGoalMinutes}
            dailyPlan={dailyPlan}
            lastSevenDays={stats.lastSevenDays}
          />
          <Tasks initialTasks={serializedTasks} />
        </div>
      </main>
    </div>
  );
}
