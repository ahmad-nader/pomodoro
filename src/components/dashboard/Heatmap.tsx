"use client";

interface DayStat {
  date: string;
  totalSeconds: number;
  sessionCount: number;
}

interface HeatmapProps {
  stats: DayStat[];
}

function getIntensity(seconds: number): string {
  if (seconds === 0) return "bg-neutral-800";
  if (seconds < 3600) return "bg-red-900";
  if (seconds < 7200) return "bg-red-700";
  if (seconds < 14400) return "bg-red-500";
  return "bg-red-400";
}

function formatHours(seconds: number) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (h === 0) return `${m}m`;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export default function Heatmap({ stats }: HeatmapProps) {
  const statsByDate = new Map(stats.map((s) => [s.date.split("T")[0], s]));

  // Build 36-week grid (~8 months), sized to fill the card at w-3 + gap-1 per column
  const WEEKS = 36;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days: Array<{ date: string; seconds: number; count: number }> = [];

  for (let i = WEEKS * 7 - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().split("T")[0];
    const stat = statsByDate.get(key);
    days.push({ date: key, seconds: stat?.totalSeconds ?? 0, count: stat?.sessionCount ?? 0 });
  }

  const weeks: typeof days[] = [];
  for (let w = 0; w < WEEKS; w++) {
    weeks.push(days.slice(w * 7, w * 7 + 7));
  }

  return (
    <div className="w-full">
      <h3 className="text-sm font-medium text-neutral-400 mb-3">Last 9 months</h3>
      <div className="flex gap-1">
        {weeks.map((week, wi) => (
          <div key={wi} className="flex flex-col gap-1">
            {week.map((day) => (
              <div
                key={day.date}
                title={
                  day.seconds > 0
                    ? `${day.date}: ${formatHours(day.seconds)} (${day.count} session${day.count !== 1 ? "s" : ""})`
                    : day.date
                }
                className={`w-3 h-3 rounded-sm ${getIntensity(day.seconds)}`}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="flex items-center gap-2 mt-2">
        <span className="text-xs text-neutral-500">Less</span>
        {["bg-neutral-800", "bg-red-900", "bg-red-700", "bg-red-500", "bg-red-400"].map((c) => (
          <div key={c} className={`w-3 h-3 rounded-sm ${c}`} />
        ))}
        <span className="text-xs text-neutral-500">More</span>
      </div>
    </div>
  );
}
