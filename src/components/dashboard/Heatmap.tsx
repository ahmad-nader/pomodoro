"use client";

import { useMemo } from "react";
import { ActivityCalendar, type Activity } from "react-activity-calendar";
import "react-activity-calendar/tooltips.css";
import { formatDuration } from "@/lib/utils";

interface DayStat {
  date: string;
  totalSeconds: number;
  sessionCount: number;
}

interface HeatmapProps {
  stats: DayStat[];
}

const WEEKS = 36;

const THEME = { dark: ["#262626", "#7f1d1d", "#b91c1c", "#ef4444", "#fca5a5"] };

function getLevel(seconds: number): number {
  if (seconds === 0) return 0;
  if (seconds < 3600) return 1;
  if (seconds < 7200) return 2;
  if (seconds < 14400) return 3;
  return 4;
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
          return `${a.date}: ${formatDuration(a.count)} (${sessions} session${sessions !== 1 ? "s" : ""})`;
        },
      },
    }),
    [sessionsByDate],
  );

  return (
    <section
      aria-labelledby="heatmap-title"
      className="flex shrink-0 flex-col gap-2 rounded-2xl border border-neutral-800 bg-neutral-900 px-4 py-3"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="heatmap-title" className="text-[15px] font-semibold">
          Focus history
        </h2>
        <span className="text-xs text-neutral-400">Last {WEEKS} weeks</span>
      </div>
      {/* These sizes only set proportions: globals.css scales the SVG to the card's width. */}
      <ActivityCalendar
        data={data}
        theme={THEME}
        colorScheme="dark"
        blockSize={12}
        blockMargin={3}
        blockRadius={2}
        fontSize={15}
        showColorLegend={false}
        showTotalCount={false}
        tooltips={tooltips}
        className="text-neutral-400"
      />
    </section>
  );
}
