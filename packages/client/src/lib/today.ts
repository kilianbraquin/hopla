import { toLocalIsoDay } from "@hopla/backend/local-iso-day";
import { useSyncExternalStore } from "react";

const CHECK_INTERVAL_IN_MILLISECONDS = 60_000;

function subscribeToTime(onTimePassed: () => void): () => void {
  const interval = setInterval(onTimePassed, CHECK_INTERVAL_IN_MILLISECONDS);
  return () => clearInterval(interval);
}

function getToday(): string {
  return toLocalIsoDay(new Date());
}

// A page stays open for days: what it tells of today would stay the one of the day it was read.
export function useToday(): string {
  return useSyncExternalStore(subscribeToTime, getToday);
}
