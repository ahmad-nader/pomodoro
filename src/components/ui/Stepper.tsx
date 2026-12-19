"use client";

import { useState } from "react";
import { Minus, Plus } from "lucide-react";

interface StepperProps {
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  format?: (value: number) => string;
  /** Lets the user type any whole number in [min, max]; `unit` is shown after the field. */
  editable?: boolean;
  unit?: string;
  inputLabel?: string;
  decrementLabel: string;
  incrementLabel: string;
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

export default function Stepper({
  value,
  onChange,
  min,
  max,
  step = 1,
  format = String,
  editable = false,
  unit,
  inputLabel,
  decrementLabel,
  incrementLabel,
}: StepperProps) {
  // While typing, the field may hold text that isn't a valid value yet (e.g. empty).
  const [draft, setDraft] = useState<string | null>(null);

  const buttonClass =
    "w-8 h-8 rounded-lg flex items-center justify-center text-neutral-300 hover:bg-neutral-800 hover:text-white transition-colors disabled:opacity-30 disabled:hover:bg-transparent";

  // Buttons snap to the step grid, so a typed 7 goes to 5 or 10 rather than 2 or 12.
  const decrement = () => onChange(clamp(Math.ceil(value / step) * step - step, min, max));
  const increment = () => onChange(clamp(Math.floor(value / step) * step + step, min, max));

  function handleInput(text: string) {
    setDraft(text);
    const n = Number(text);
    if (text !== "" && Number.isInteger(n) && n >= min && n <= max) onChange(n);
  }

  function handleBlur() {
    const n = Number(draft);
    if (draft !== null && draft !== "" && Number.isFinite(n)) onChange(clamp(Math.round(n), min, max));
    setDraft(null);
  }

  return (
    <div className="h-10 px-1 flex items-center gap-1 rounded-[10px] border border-neutral-700 bg-neutral-950 shrink-0">
      <button
        type="button"
        aria-label={decrementLabel}
        disabled={value <= min}
        onClick={decrement}
        className={buttonClass}
      >
        <Minus size={16} aria-hidden />
      </button>
      {editable ? (
        <label className="min-w-14 flex items-baseline justify-center gap-1 text-sm tabular-nums text-white">
          <input
            type="number"
            inputMode="numeric"
            aria-label={inputLabel}
            min={min}
            max={max}
            step={1}
            value={draft ?? String(value)}
            onChange={(e) => handleInput(e.target.value)}
            onBlur={handleBlur}
            className="w-9 bg-transparent text-right outline-none rounded focus-visible:ring-1 focus-visible:ring-neutral-500 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          />
          {unit && <span className="text-neutral-400">{unit}</span>}
        </label>
      ) : (
        <span aria-live="polite" className="min-w-14 text-center text-sm tabular-nums text-white">
          {format(value)}
        </span>
      )}
      <button
        type="button"
        aria-label={incrementLabel}
        disabled={value >= max}
        onClick={increment}
        className={buttonClass}
      >
        <Plus size={16} aria-hidden />
      </button>
    </div>
  );
}
