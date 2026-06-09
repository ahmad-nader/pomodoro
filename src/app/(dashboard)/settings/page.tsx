import Link from "next/link";
import { requireAuth } from "@/lib/auth-helpers";
import { db } from "@/lib/db";
import SettingsForm from "@/components/settings/SettingsForm";

const DEFAULTS = {
  pomodoroDuration: 1500,
  shortBreakDuration: 300,
  longBreakDuration: 900,
  dailyGoalMinutes: 480,
};

export default async function SettingsPage() {
  const session = await requireAuth();
  const userId = session.user!.id!;

  const raw = await db.userSettings.findUnique({ where: { userId } });
  const settings = raw ?? DEFAULTS;

  return (
    <div className="min-h-screen bg-neutral-950 text-white">
      <header className="border-b border-neutral-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/" className="text-neutral-400 hover:text-white transition-colors text-sm">
            ← Back
          </Link>
          <span className="text-neutral-700">|</span>
          <span className="font-semibold">Settings</span>
        </div>
      </header>

      <main className="max-w-md mx-auto px-6 py-12">
        <SettingsForm initialSettings={settings} />
      </main>
    </div>
  );
}
