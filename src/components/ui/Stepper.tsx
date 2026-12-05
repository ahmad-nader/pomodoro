"use client";

import { Minus, Plus } from "lucide-react";

interface StepperProps {
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  format?: (value: number) => string;
  decrementLabel: string;
  incrementLabel: string;
}

export default function Stepper({
  value,
  onChange,
  min,
  max,
  step = 1,
  format = String,
  decrementLabel,
  incrementLabel,
}: StepperProps) {
  const buttonClass =
    "w-8 h-8 rounded-lg flex items-center justify-center text-neutral-300 hover:bg-neutral-800 hover:text-white transition-colors disabled:opacity-30 disabled:hover:bg-transparent";

  return (
    <div className="h-10 px-1 flex items-center gap-1 rounded-[10px] border border-neutral-700 bg-neutral-950 shrink-0">
      <button
        type="button"
        aria-label={decrementLabel}
        disabled={value <= min}
        onClick={() => onChange(Math.max(min, value - step))}
        className={buttonClass}
      >
        <Minus size={16} aria-hidden />
      </button>
      <span aria-live="polite" className="min-w-14 text-center text-sm tabular-nums text-white">
        {format(value)}
      </span>
      <button
        type="button"
        aria-label={incrementLabel}
        disabled={value >= max}
        onClick={() => onChange(Math.min(max, value + step))}
        className={buttonClass}
      >
        <Plus size={16} aria-hidden />
      </button>
    </div>
  );
}
