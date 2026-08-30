"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { DailyPlan } from "@/lib/plan";

interface StatsCardsProps {
  streak: number;
  totalSeconds: number;
  todaySessions: number;
  dailyGoalMinutes: number;
  dailyPlan: DailyPlan;
}

function formatHours(seconds: number) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (h === 0) return `${m}m`;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

function toHours(minutes: number) {
  const h = minutes / 60;
  return Number.isInteger(h) ? h : parseFloat(h.toFixed(1));
}

export default function StatsCards({ streak, totalSeconds, todaySessions, dailyGoalMinutes, dailyPlan }: StatsCardsProps) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [resetting, setResetting] = useState(false);

  const progress = dailyPlan.totalSessions > 0
    ? Math.min(todaySessions / dailyPlan.totalSessions, 1)
    : 0;
  const done = todaySessions >= dailyPlan.totalSessions && dailyPlan.totalSessions > 0;

  async function confirmReset() {
    setResetting(true);
    await fetch("/api/stats/today", { method: "DELETE" });
    setResetting(false);
    setConfirming(false);
    router.refresh();
  }

  return (
    <div className="grid grid-cols-3 gap-3 shrink-0">
      {/* Today */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-3 flex flex-col justify-between">
        <div>
          <p className="text-xs text-neutral-400 mb-1">Today</p>
          <div className="flex items-baseline gap-1">
            <p className={`text-xl font-bold ${done ? "text-green-400" : "text-white"}`}>
              {todaySessions}
            </p>
            <span className="text-neutral-500 text-sm">/ {dailyPlan.totalSessions}</span>
          </div>
          <div className="mt-2 h-1 bg-neutral-800 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${done ? "bg-green-400" : "bg-red-500"}`}
              style={{ width: `${progress * 100}%` }}
            />
          </div>
          <p className="text-xs text-neutral-500 mt-1">
            {done ? "goal reached!" : `sessions · ${toHours(dailyGoalMinutes)}h goal`}
          </p>
        </div>

        {/* Reset */}
        <div className="mt-3">
          {confirming ? (
            <div className="flex items-center gap-2">
              <span className="text-xs text-neutral-400">Reset?</span>
              <button
                onClick={confirmReset}
                disabled={resetting}
                className="text-xs px-2 py-0.5 rounded border border-red-800 bg-red-950 text-red-400 hover:bg-red-900 hover:text-red-300 transition-colors disabled:opacity-50"
              >
                {resetting ? "…" : "Yes"}
              </button>
              <button
                onClick={() => setConfirming(false)}
                className="text-xs px-2 py-0.5 rounded border border-neutral-700 bg-neutral-800 text-neutral-400 hover:bg-neutral-700 hover:text-white transition-colors"
              >
                No
              </button>
            </div>
          ) : (
            todaySessions > 0 && (
              <button
                onClick={() => setConfirming(true)}
                className="text-xs px-2 py-0.5 rounded border border-neutral-700 bg-neutral-800 text-neutral-400 hover:bg-neutral-700 hover:text-white transition-colors"
              >
                Reset day
              </button>
            )
          )}
        </div>
      </div>

      {/* Streak */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-3">
        <p className="text-xs text-neutral-400 mb-1">Streak</p>
        <p className="text-xl font-bold text-white">{streak}</p>
        <p className="text-xs text-neutral-500">{streak === 1 ? "day" : "days"}</p>
      </div>

      {/* Total */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-3">
        <p className="text-xs text-neutral-400 mb-1">Total focus</p>
        <p className="text-xl font-bold text-white">{formatHours(totalSeconds)}</p>
        <p className="text-xs text-neutral-500">all time</p>
      </div>
    </div>
  );
}
