"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface SettingsFormProps {
  initialSettings: {
    pomodoroDuration: number;
    shortBreakDuration: number;
    longBreakDuration: number;
    dailyGoalMinutes: number;
  };
  onSave?: () => void;
}

export default function SettingsForm({ initialSettings, onSave }: SettingsFormProps) {
  const router = useRouter();
  const [pomMin, setPomMin] = useState(Math.round(initialSettings.pomodoroDuration / 60));
  const [shortMin, setShortMin] = useState(Math.round(initialSettings.shortBreakDuration / 60));
  const [longMin, setLongMin] = useState(Math.round(initialSettings.longBreakDuration / 60));
  const [goalHours, setGoalHours] = useState(
    parseFloat((initialSettings.dailyGoalMinutes / 60).toFixed(1))
  );
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleSave() {
    setSaving(true);
    await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        pomodoroDuration: Math.max(1, pomMin) * 60,
        shortBreakDuration: Math.max(1, shortMin) * 60,
        longBreakDuration: Math.max(1, longMin) * 60,
        dailyGoalMinutes: Math.round(Math.max(0.5, goalHours) * 60),
      }),
    });
    setSaving(false);
    setSaved(true);
    router.refresh();
    setTimeout(() => {
      setSaved(false);
      onSave?.();
    }, 800);
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-6">
        <fieldset className="flex flex-col gap-4">
          <legend className="text-xs font-medium text-neutral-400 uppercase tracking-widest mb-2">
            Timer durations
          </legend>

          <Field label="Pomodoro" unit="min">
            <input
              type="number"
              min={1}
              max={180}
              value={pomMin}
              onChange={(e) => setPomMin(Number(e.target.value))}
              className="w-20 bg-neutral-800 border border-neutral-700 text-white rounded-lg px-3 py-2 text-sm text-center"
            />
          </Field>

          <Field label="Short break" unit="min">
            <input
              type="number"
              min={1}
              max={60}
              value={shortMin}
              onChange={(e) => setShortMin(Number(e.target.value))}
              className="w-20 bg-neutral-800 border border-neutral-700 text-white rounded-lg px-3 py-2 text-sm text-center"
            />
          </Field>

          <Field label="Long break" unit="min">
            <input
              type="number"
              min={1}
              max={60}
              value={longMin}
              onChange={(e) => setLongMin(Number(e.target.value))}
              className="w-20 bg-neutral-800 border border-neutral-700 text-white rounded-lg px-3 py-2 text-sm text-center"
            />
          </Field>
        </fieldset>

        <div className="border-t border-neutral-800" />

        <fieldset className="flex flex-col gap-4">
          <legend className="text-xs font-medium text-neutral-400 uppercase tracking-widest mb-2">
            Daily goal
          </legend>

          <Field label="Target focus time" unit="hours" hint="Includes break time between sessions">
            <input
              type="number"
              min={0.5}
              max={24}
              step={0.5}
              value={goalHours}
              onChange={(e) => setGoalHours(Number(e.target.value))}
              className="w-20 bg-neutral-800 border border-neutral-700 text-white rounded-lg px-3 py-2 text-sm text-center"
            />
          </Field>
        </fieldset>
      </div>

      <button
        onClick={handleSave}
        disabled={saving || saved}
        className={`self-start px-6 py-2.5 rounded-xl font-semibold text-sm transition-colors ${
          saved
            ? "bg-green-500 text-white"
            : "bg-red-500 hover:bg-red-400 text-white disabled:opacity-60"
        }`}
      >
        {saved ? "Saved" : saving ? "Saving…" : "Save settings"}
      </button>
    </div>
  );
}

function Field({
  label,
  unit,
  hint,
  children,
}: {
  label: string;
  unit: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex flex-col gap-0.5">
        <span className="text-sm text-white">{label}</span>
        {hint && <span className="text-xs text-neutral-500">{hint}</span>}
      </div>
      <div className="flex items-center gap-2">
        {children}
        <span className="text-sm text-neutral-500">{unit}</span>
      </div>
    </div>
  );
}
