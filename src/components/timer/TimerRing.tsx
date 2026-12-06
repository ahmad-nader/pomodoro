// SVG drawing units on a 0–100 scale, so each value reads as a percentage of the ring's
// width. The viewBox stretches them to whatever size the ring is rendered at.
const VIEWBOX = 100;
const STROKE = 4.5; // ring thickness: 4.5% of the ring's width
const RADIUS = 50 - STROKE; // keeps the stroke, round caps included, inside the box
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

/**
 * Square ring sized to the smaller of its container's width and height, so it scales with
 * the screen in both directions. The parent must set `container-type: size`. Text inside
 * scales with the ring via container units.
 */
export default function TimerRing({
  progress,
  displayTime,
  ringClassName,
  label,
  labelClassName,
  status,
}: TimerRingProps) {
  const center = VIEWBOX / 2;
  return (
    <div className="relative flex size-[min(100cqw,100cqh)] shrink-0 items-center justify-center [container-type:size]">
      <svg className="absolute inset-0 h-full w-full -rotate-90" viewBox={`0 0 ${VIEWBOX} ${VIEWBOX}`} aria-hidden>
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
      <div className="flex flex-col items-center gap-1">
        <span className={`text-xs font-semibold uppercase tracking-widest ${labelClassName}`}>{label}</span>
        <span className="font-mono text-[22cqh] font-bold leading-none tabular-nums text-white">
          {displayTime}
        </span>
        <span className="max-w-[75cqw] text-center text-xs leading-tight text-neutral-400">{status}</span>
      </div>
    </div>
  );
}
