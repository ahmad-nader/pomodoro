import type { StoredSession } from "@/types/timer.types";

export function pad(n: number) {
  return String(n).padStart(2, "0");
}

export function formatTime(seconds: number) {
  const m = Math.floor(Math.abs(seconds) / 60);
  const s = Math.abs(seconds) % 60;
  return `${pad(m)}:${pad(s)}`;
}

export function playCompletionSound() {
  const ctx = new AudioContext();
  const gain = ctx.createGain();
  gain.connect(ctx.destination);
  [[880, 0], [1100, 0.15], [1320, 0.3]].forEach(([freq, delay]) => {
    const osc = ctx.createOscillator();
    osc.connect(gain);
    osc.type = "sine";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.25, ctx.currentTime + delay);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + 0.8);
    osc.start(ctx.currentTime + delay);
    osc.stop(ctx.currentTime + delay + 0.8);
  });
}

export async function recordSession(stored: StoredSession) {
  const endedAt = new Date(
    new Date(stored.startedAt).getTime() + stored.durationSeconds * 1000 + (stored.pausedMs ?? 0)
  ).toISOString();
  const res = await fetch("/api/sessions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      startedAt: stored.startedAt,
      endedAt,
      durationSeconds: stored.durationSeconds,
      label: stored.label,
      isStopwatch: stored.isStopwatch,
    }),
  });
  if (!res.ok) throw new Error(`Failed to record session (${res.status})`);
}
