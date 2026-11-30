"use client";

import { useMemo } from "react";
import { ActivityCalendar, type Activity } from "react-activity-calendar";
import "react-activity-calendar/tooltips.css";

interface DayStat {
  date: string;
  totalSeconds: number;
  sessionCount: number;
}

interface HeatmapProps {
  stats: DayStat[];
}

const WEEKS = 36;

const THEME = { dark: ["#262626", "#7f1d1d", "#b91c1c", "#ef4444", "#f87171"] };

function getLevel(seconds: number): number {
  if (seconds === 0) return 0;
  if (seconds < 3600) return 1;
  if (seconds < 7200) return 2;
  if (seconds < 14400) return 3;
  return 4;
}

function formatHours(seconds: number) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (h === 0) return `${m}m`;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

function toDateKey(d: Date) {
  return d.toISOString().split("T")[0];
}

export default function Heatmap({ stats }: HeatmapProps) {
  const sessionsByDate = useMemo(
    () => new Map(stats.map((s) => [s.date.split("T")[0], s.sessionCount])),
    [stats],
  );


  const data = useMemo<Activity[]>(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const start = new Date(today);
    start.setDate(start.getDate() - (WEEKS * 7 - 1));
    const startKey = toDateKey(start);
    const endKey = toDateKey(today);

    const inRange = stats
      .map((s) => ({ date: s.date.split("T")[0], count: s.totalSeconds, level: getLevel(s.totalSeconds) }))
      .filter((a) => a.date >= startKey && a.date <= endKey)
      .sort((a, b) => a.date.localeCompare(b.date));

    if (inRange[0]?.date !== startKey) inRange.unshift({ date: startKey, count: 0, level: 0 });
    if (inRange.at(-1)?.date !== endKey) inRange.push({ date: endKey, count: 0, level: 0 });
    return inRange;
  }, [stats]);

  const tooltips = useMemo(
    () => ({
      activity: {
        text: (a: Activity) => {
          if (a.count === 0) return a.date;
          const sessions = sessionsByDate.get(a.date) ?? 0;
          return `${a.date}: ${formatHours(a.count)} (${sessions} session${sessions !== 1 ? "s" : ""})`;
        },
      },
    }),
    [sessionsByDate],
  );

  return (
    <div className="w-full">
      <h3 className="text-xs font-medium text-neutral-400 mb-2">Last 9 months</h3>
      <ActivityCalendar
        data={data}
        theme={THEME}
        colorScheme="dark"
        blockSize={12}
        blockMargin={4}
        blockRadius={2}
        fontSize={12}
        showTotalCount={false}
        tooltips={tooltips}
        className="text-neutral-500"
      />
    </div>
  );
}
