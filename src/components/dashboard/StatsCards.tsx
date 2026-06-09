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
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(toHours(dailyGoalMinutes));

  async function saveGoal() {
    const hours = Math.max(0.5, Math.min(24, draft || 0.5));
    const minutes = Math.round(hours * 60);
    setEditing(false);
    await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dailyGoalMinutes: minutes }),
    });
    router.refresh();
  }

  const progress = dailyPlan.totalSessions > 0
    ? Math.min(todaySessions / dailyPlan.totalSessions, 1)
    : 0;
  const done = todaySessions >= dailyPlan.totalSessions && dailyPlan.totalSessions > 0;

  return (
    <div className="grid grid-cols-3 gap-4">
      {/* Today */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-4">
        <p className="text-xs text-neutral-400 mb-1">Today</p>
        <div className="flex items-baseline gap-1">
          <p className={`text-2xl font-bold ${done ? "text-green-400" : "text-white"}`}>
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
        <p className="text-xs text-neutral-500 mt-1 flex items-center gap-1 flex-wrap">
          {done ? (
            "goal reached!"
          ) : (
            <>
              sessions · goal:&nbsp;
              {editing ? (
                <input
                  type="number"
                  min={0.5}
                  max={24}
                  step={0.5}
                  value={draft}
                  autoFocus
                  onChange={(e) => setDraft(Number(e.target.value))}
                  onBlur={saveGoal}
                  onKeyDown={(e) => e.key === "Enter" && saveGoal()}
                  className="w-10 bg-transparent border-b border-neutral-500 text-neutral-300 text-xs text-center outline-none"
                />
              ) : (
                <button
                  onClick={() => { setDraft(toHours(dailyGoalMinutes)); setEditing(true); }}
                  className="hover:text-neutral-300 transition-colors"
                  title="Edit daily goal"
                >
                  {toHours(dailyGoalMinutes)}h
                </button>
              )}
            </>
          )}
        </p>
      </div>

      {/* Streak */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-4">
        <p className="text-xs text-neutral-400 mb-1">Streak</p>
        <p className="text-2xl font-bold text-white">{streak}</p>
        <p className="text-xs text-neutral-500">{streak === 1 ? "day" : "days"}</p>
      </div>

      {/* Total */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-4">
        <p className="text-xs text-neutral-400 mb-1">Total focus</p>
        <p className="text-2xl font-bold text-white">{formatHours(totalSeconds)}</p>
        <p className="text-xs text-neutral-500">all time</p>
      </div>
    </div>
  );
}
