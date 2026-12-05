const SIZE = 232;
const STROKE = 10;
const RADIUS = 104;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

interface TimerRingProps {
  progress: number;
  displayTime: string;
  /** Tailwind stroke class for the progress arc, e.g. "stroke-red-500". */
  ringClassName: string;
  label: string;
  labelClassName: string;
  status: string;
}

export default function TimerRing({
  progress,
  displayTime,
  ringClassName,
  label,
  labelClassName,
  status,
}: TimerRingProps) {
  const center = SIZE / 2;
  return (
    <div className="relative flex h-58 w-58 shrink-0 items-center justify-center">
      <svg className="absolute inset-0 -rotate-90" width={SIZE} height={SIZE} aria-hidden>
        <circle cx={center} cy={center} r={RADIUS} fill="none" strokeWidth={STROKE} className="stroke-neutral-800" />
        <circle
          cx={center}
          cy={center}
          r={RADIUS}
          fill="none"
          strokeWidth={STROKE}
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - progress)}
          strokeLinecap="round"
          className={`transition-[stroke-dashoffset,stroke] duration-1000 ${ringClassName}`}
        />
      </svg>
      <div className="flex flex-col items-center gap-1.5">
        <span className={`text-xs font-semibold uppercase tracking-widest ${labelClassName}`}>{label}</span>
        <span className="font-mono text-[52px] font-bold leading-none tabular-nums text-white">{displayTime}</span>
        <span className="text-[13px] text-neutral-400">{status}</span>
      </div>
    </div>
  );
}
