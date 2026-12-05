"use client";

import { useState, type ReactNode } from "react";
import { Ellipsis } from "lucide-react";
import { useResetToday } from "@/hooks/use-reset-today";
import { formatDuration } from "@/lib/utils";
import type { DailyPlan } from "@/lib/plan";
import type { WeekDay } from "@/lib/dashboard-data";

interface StatsCardsProps {
  streak: number;
  totalSeconds: number;
  todaySessions: number;
  todaySeconds: number;
  dailyGoalMinutes: number;
  dailyPlan: DailyPlan;
  lastSevenDays: WeekDay[];
}

export default function StatsCards({
  streak,
  totalSeconds,
  todaySessions,
  todaySeconds,
  dailyGoalMinutes,
  dailyPlan,
  lastSevenDays,
}: StatsCardsProps) {
  const [confirming, setConfirming] = useState(false);
  const resetToday = useResetToday();

  const progress = dailyPlan.totalSessions > 0 ? Math.min(todaySessions / dailyPlan.totalSessions, 1) : 0;
  const done = dailyPlan.totalSessions > 0 && todaySessions >= dailyPlan.totalSessions;

  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-3 shrink-0">
      <Tile label="Today">
        <div className="absolute right-2.5 top-2.5">
          {todaySessions > 0 && !confirming && (
            <button
              type="button"
              onClick={() => setConfirming(true)}
              aria-label="Reset today's sessions"
              title="Reset today"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-400 transition-colors hover:bg-neutral-800 hover:text-white"
            >
              <Ellipsis size={16} aria-hidden />
            </button>
          )}
        </div>
        {confirming ? (
          <div className="flex flex-1 flex-col justify-center gap-2.5">
            <p className="text-sm text-neutral-300">Delete today’s sessions?</p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={resetToday.isPending}
                onClick={() => resetToday.mutate(undefined, { onSuccess: () => setConfirming(false) })}
                className="h-8 rounded-lg border border-red-900 bg-red-950 px-3 text-xs font-medium text-red-300 transition-colors hover:bg-red-900 disabled:opacity-50"
              >
                {resetToday.isPending ? "Resetting…" : "Reset"}
              </button>
              <button
                type="button"
                onClick={() => setConfirming(false)}
                className="h-8 rounded-lg border border-neutral-700 bg-neutral-800 px-3 text-xs font-medium text-neutral-300 transition-colors hover:bg-neutral-700"
              >
                Cancel
              </button>
            </div>
            {resetToday.isError && (
              <p role="alert" className="text-xs text-red-400">Couldn’t reset. Try again.</p>
            )}
          </div>
        ) : (
          <>
            <div className="flex items-baseline gap-1.5">
              <span className={`text-[28px] font-bold tabular-nums ${done ? "text-emerald-400" : "text-white"}`}>
                {todaySessions}
              </span>
              <span className="text-[15px] text-neutral-400">/ {dailyPlan.totalSessions} sessions</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-neutral-800">
              <div
                className={`h-full rounded-full transition-all duration-500 ${done ? "bg-emerald-400" : "bg-red-500"}`}
                style={{ width: `${progress * 100}%` }}
              />
            </div>
            <span className="text-xs text-neutral-400">
              {done
                ? "Goal reached"
                : `${formatDuration(todaySeconds)} focused · ${formatDuration(dailyGoalMinutes * 60)} goal`}
            </span>
          </>
        )}
      </Tile>

      <Tile label="Streak">
        <div className="flex items-baseline gap-1.5">
          <span className="text-[28px] font-bold tabular-nums">{streak}</span>
          <span className="text-[15px] text-neutral-400">{streak === 1 ? "day" : "days"}</span>
        </div>
        <ol className="grid grid-cols-7 gap-1" aria-label="Last 7 days">
          {lastSevenDays.map((day) => (
            <li key={day.date} className="flex flex-col items-center gap-1">
              <span
                className={`h-4.5 w-full max-w-4.5 rounded-[5px] ${day.active ? "bg-red-500" : "bg-neutral-800"} ${
                  day.isToday ? "ring-[1.5px] ring-inset ring-neutral-400" : ""
                }`}
              />
              <span className="text-[10px] text-neutral-400">
                {day.label}
                <span className="sr-only">{day.active ? ": focused" : ": no sessions"}</span>
              </span>
            </li>
          ))}
        </ol>
      </Tile>

      <Tile label="Total focus">
        <span className="text-[28px] font-bold tabular-nums">{formatDuration(totalSeconds)}</span>
        <span className="text-xs text-neutral-400">last 90 days</span>
      </Tile>
    </div>
  );
}

function Tile({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section
      aria-label={label}
      className="relative flex flex-col gap-2.5 rounded-2xl border border-neutral-800 bg-neutral-900 p-4"
    >
      <span className="text-[13px] text-neutral-400">{label}</span>
      {children}
    </section>
  );
}
