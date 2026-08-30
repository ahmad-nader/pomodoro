const RADIUS = 76;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

interface TimerRingProps {
  ringColor: string;
  progress: number;
  displayTime: string;
}

export default function TimerRing({ ringColor, progress, displayTime }: TimerRingProps) {
  return (
    <div className="relative w-44 h-44 flex items-center justify-center">
      <svg className="absolute inset-0 -rotate-90" width="176" height="176">
        <circle cx="88" cy="88" r={RADIUS} fill="none" stroke="#262626" strokeWidth="7" />
        <circle
          cx="88"
          cy="88"
          r={RADIUS}
          fill="none"
          stroke={ringColor}
          strokeWidth="7"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - progress)}
          strokeLinecap="round"
          className="transition-all duration-1000"
        />
      </svg>
      <span className="text-4xl font-mono font-bold text-white tabular-nums">
        {displayTime}
      </span>
    </div>
  );
}
