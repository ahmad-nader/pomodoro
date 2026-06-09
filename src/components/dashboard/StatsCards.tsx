interface StatsCardsProps {
  streak: number;
  totalSeconds: number;
  todaySessions: number;
}

function formatHours(seconds: number) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (h === 0) return `${m}m`;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export default function StatsCards({ streak, totalSeconds, todaySessions }: StatsCardsProps) {
  return (
    <div className="grid grid-cols-3 gap-4">
      <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-4">
        <p className="text-xs text-neutral-400 mb-1">Current streak</p>
        <p className="text-2xl font-bold text-white">{streak}</p>
        <p className="text-xs text-neutral-500">{streak === 1 ? "day" : "days"}</p>
      </div>
      <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-4">
        <p className="text-xs text-neutral-400 mb-1">Total focus time</p>
        <p className="text-2xl font-bold text-white">{formatHours(totalSeconds)}</p>
        <p className="text-xs text-neutral-500">all time</p>
      </div>
      <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-4">
        <p className="text-xs text-neutral-400 mb-1">Today</p>
        <p className="text-2xl font-bold text-white">{todaySessions}</p>
        <p className="text-xs text-neutral-500">{todaySessions === 1 ? "session" : "sessions"}</p>
      </div>
    </div>
  );
}
