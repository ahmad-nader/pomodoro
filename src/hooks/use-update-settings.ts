import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import type { TimerSettings } from "@/types/timer.types";

export function useUpdateSettings() {
  const router = useRouter();
  return useMutation({
    mutationFn: async (settings: TimerSettings) => {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      if (!res.ok) throw new Error(`Failed to save settings (${res.status})`);
    },
    // Settings and the daily plan are rendered on the server, so re-fetch the page.
    onSuccess: () => router.refresh(),
  });
}
