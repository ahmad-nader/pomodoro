/** Weeks of history the heatmap shows; the server loads exactly this much. */
export const HEATMAP_WEEKS = 36;

/** Formats a duration in seconds as "45m", "2h" or "1h 15m". */
export function formatDuration(seconds: number) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (h === 0) return `${m}m`;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}
