import type { WaitingFor } from "@/lib/api";

export function hasLinkEvents({ links }: Extract<WaitingFor, { kind: "linkActivity" }>): boolean {
  return links.some(({ events }) => events.length > 0);
}

// The activity of the links is never told as the end of the wait, which goes on with the next one.
export function isFulfilledOrHasLinkEvents(waitingFor: WaitingFor | null): boolean {
  if (waitingFor === null) {
    return false;
  }
  return waitingFor.kind === "linkActivity" ? hasLinkEvents(waitingFor) : waitingFor.isFulfilled;
}
