import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

export function useResetToday() {
  const router = useRouter();
  return useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/stats/today", { method: "DELETE" });
      if (!res.ok) throw new Error(`Failed to reset today (${res.status})`);
    },
    onSuccess: () => router.refresh(),
  });
}
