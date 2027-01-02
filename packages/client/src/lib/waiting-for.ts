import type { WaitingFor } from "@/lib/api";

// The activity of the links is never told as the end of the wait.
export function isWaitFulfilled(waitingFor: WaitingFor | null): boolean {
  return waitingFor !== null && waitingFor.kind !== "linkActivity" && waitingFor.isFulfilled;
}
