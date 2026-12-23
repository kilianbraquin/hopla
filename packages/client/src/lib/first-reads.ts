import type { UseQueryResult } from "@tanstack/react-query";

// A query without data is pending again each time it is read, even after a read that failed: its
// skeleton would take the place of the failure each time the window gets the focus.
export function isFirstReadPending({
  isPending,
  errorUpdateCount,
}: Pick<UseQueryResult, "isPending" | "errorUpdateCount">): boolean {
  return isPending && errorUpdateCount === 0;
}
