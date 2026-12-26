import type { Synchronization } from "./synchronizer.ts";

// GitHub asks to wait at least a minute before a request that follows one over its limits.
export const SYNCHRONIZATION_CHECK_INTERVAL_IN_MILLISECONDS = 60 * 1000;
const SYNCHRONIZATION_INTERVAL_IN_MILLISECONDS = 5 * 60 * 1000;

// A service out of reach is asked again at each check, as a machine that wakes up synchronizes
// before its network is back.
export function isSynchronizationDue(lastSynchronization: Synchronization | null): boolean {
  if (lastSynchronization === null || Object.values(lastSynchronization).includes("unreachable")) {
    return true;
  }
  const nextCheckAt = Date.now() + SYNCHRONIZATION_CHECK_INTERVAL_IN_MILLISECONDS;
  const outdatedAt =
    lastSynchronization.finishedAt.getTime() + SYNCHRONIZATION_INTERVAL_IN_MILLISECONDS;
  return outdatedAt < nextCheckAt;
}
