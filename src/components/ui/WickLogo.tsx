interface WickLogoProps {
  size?: number;
}

/** Candle mark: red flame over a light candle, on a dark tile. */
export default function WickLogo({ size = 28 }: WickLogoProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none" role="img" aria-label="Wick">
      <rect width="28" height="28" rx="8" fill="#262626" />
      <path d="M14 5.5c2.2 2.6 3.2 4.4 3.2 6a3.2 3.2 0 0 1-6.4 0c0-1.6 1-3.4 3.2-6z" fill="#ef4444" />
      <rect x="11" y="16.5" width="6" height="7" rx="1.5" fill="#e5e5e5" />
    </svg>
  );
}
