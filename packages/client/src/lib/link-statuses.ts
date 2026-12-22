import { hashKey, useQueryClient } from "@tanstack/react-query";
import { useEffect, useEffectEvent } from "react";
import type { Signal } from "@/lib/api";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import {
  type LinkStatusDescription,
  type LinkStatusOf,
  SYNCHRONIZED_INTEGRATIONS,
  type SynchronizedIntegrationId,
} from "@/lib/synchronized-integrations";

export type LinkStatus = Extract<Signal, { kind: "status" }>["value"];

export function describeLinkStatus<Id extends SynchronizedIntegrationId>(
  status: LinkStatusOf<Id> & { service: Id },
): LinkStatusDescription {
  return SYNCHRONIZED_INTEGRATIONS[status.service].describeStatus(status);
}

// The backend records the status it reads with a page as an observation before it answers. Reading
// the database after each page would read it once per link each time a task opens, for nothing
// unless that status differs from the observed one.
export function useObservedStatusKeptUpToDate({
  observedStatus,
  readStatus,
  readAt,
}: {
  observedStatus: LinkStatus | undefined;
  readStatus: LinkStatus | undefined;
  readAt: number;
}): void {
  const queryClient = useQueryClient();
  const readDatabaseAgainOnNewStatus = useEffectEvent(() => {
    const isReadStatusDifferent =
      observedStatus !== undefined &&
      readStatus !== undefined &&
      hashKey([readStatus]) !== hashKey([observedStatus]);
    if (isReadStatusDifferent) {
      void invalidateDatabaseQueries(queryClient);
    }
  });

  // An observed status that changes on its own is newer than the page: only a read page counts.
  useEffect(() => {
    readDatabaseAgainOnNewStatus();
  }, [readAt]);
}
