"use client";

import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import Stepper from "@/components/ui/Stepper";
import { useUpdateSettings } from "@/hooks/use-update-settings";
import { calculateDailyPlan } from "@/lib/plan";
import { formatDuration } from "@/lib/utils";
import type { TimerSettings } from "@/types/timer.types";

interface SettingsFormProps {
  initialSettings: TimerSettings;
  onSave?: () => void;
  onCancel?: () => void;
}

const MAX_PLAN_DOTS = 24;
const formatGoal = (m: number) => formatDuration(m * 60);

export default function SettingsForm({ initialSettings, onSave, onCancel }: SettingsFormProps) {
  const [pomMin, setPomMin] = useState(Math.round(initialSettings.pomodoroDuration / 60));
  const [shortMin, setShortMin] = useState(Math.round(initialSettings.shortBreakDuration / 60));
  const [longMin, setLongMin] = useState(Math.round(initialSettings.longBreakDuration / 60));
  const [goalMin, setGoalMin] = useState(initialSettings.dailyGoalMinutes);
  const updateSettings = useUpdateSettings();

  const plan = useMemo(
    () => calculateDailyPlan(goalMin, pomMin * 60, shortMin * 60, longMin * 60),
    [goalMin, pomMin, shortMin, longMin],
  );
  const lastIsShort = plan.lastSessionDuration < pomMin * 60;

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    updateSettings.mutate(
      {
        pomodoroDuration: pomMin * 60,
        shortBreakDuration: shortMin * 60,
        longBreakDuration: longMin * 60,
        dailyGoalMinutes: goalMin,
      },
      { onSuccess: () => onSave?.() },
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      <fieldset className="flex flex-col">
        <legend className="mb-2 text-xs font-semibold uppercase tracking-widest text-neutral-400">
          Durations
        </legend>
        <Row label="Pomodoro" dotClass="bg-red-500">
          <Stepper value={pomMin} onChange={setPomMin} min={1} max={120} step={5} editable unit="min"
            inputLabel="Pomodoro minutes" decrementLabel="Shorter pomodoro" incrementLabel="Longer pomodoro" />
        </Row>
        <Row label="Short break" dotClass="bg-emerald-500">
          <Stepper value={shortMin} onChange={setShortMin} min={1} max={60} editable unit="min"
            inputLabel="Short break minutes" decrementLabel="Shorter short break" incrementLabel="Longer short break" />
        </Row>
        <Row label="Long break" dotClass="bg-emerald-500">
          <Stepper value={longMin} onChange={setLongMin} min={1} max={60} step={5} editable unit="min"
            inputLabel="Long break minutes" decrementLabel="Shorter long break" incrementLabel="Longer long break" />
        </Row>
      </fieldset>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-xs font-semibold uppercase tracking-widest text-neutral-400">
          Daily goal
        </legend>
        <div className="flex items-center justify-between gap-4">
          <span className="text-[15px] text-white">Focus time per day</span>
          <Stepper value={goalMin} onChange={setGoalMin} min={30} max={1440} step={30} format={formatGoal}
            decrementLabel="Decrease daily goal" incrementLabel="Increase daily goal" />
        </div>
        <div className="flex flex-col gap-2.5 rounded-xl border border-neutral-800 bg-neutral-950 px-4 py-3.5">
          <div className="flex flex-wrap gap-1" aria-hidden>
            {Array.from({ length: Math.min(plan.totalSessions, MAX_PLAN_DOTS) }).map((_, i) => (
              <span key={i} className={`h-2 w-6 rounded-full bg-red-500 ${(i + 1) % 4 === 0 ? "mr-2.5" : ""}`} />
            ))}
          </div>
          <p className="text-[13px] text-neutral-400">
            That’s <span className="font-semibold text-white">{plan.totalSessions} focus sessions</span> a
            day, breaks included. Long break after every 4th.
            {lastIsShort && ` The last one is ${formatDuration(plan.lastSessionDuration)}.`}
          </p>
        </div>
      </fieldset>

      {updateSettings.isError && (
        <p role="alert" className="text-sm text-red-400">
          Couldn’t save your settings. Please try again.
        </p>
      )}

      <div className="flex justify-end gap-2.5">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="h-11 rounded-xl bg-neutral-800 px-4.5 text-sm font-semibold text-white transition-colors hover:bg-neutral-700"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={updateSettings.isPending}
          className="h-11 rounded-xl bg-neutral-200 px-5.5 text-sm font-semibold text-neutral-950 transition-colors hover:bg-white disabled:opacity-60"
        >
          {updateSettings.isPending ? "Saving…" : "Save changes"}
        </button>
      </div>
    </form>
  );
}

function Row({ label, dotClass, children }: { label: string; dotClass: string; children: ReactNode }) {
  return (
    <div className="flex min-h-14 items-center justify-between gap-4 border-b border-neutral-800">
      <div className="flex items-center gap-2.5">
        <span aria-hidden className={`h-2 w-2 rounded-full ${dotClass}`} />
        <span className="text-[15px] text-white">{label}</span>
      </div>
      {children}
    </div>
  );
}
