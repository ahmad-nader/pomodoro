import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { recordSession } from "@/lib/timer.utils";

export function useRecordSession() {
  const router = useRouter();
  return useMutation({
    mutationFn: recordSession,
    onError: (error) => console.error("Failed to record session", error),
    // Stats are rendered on the server, so re-fetch the page either way.
    onSettled: () => router.refresh(),
  });
}
