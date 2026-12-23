import { hashKey, useQueryClient } from "@tanstack/react-query";
import { useEffect, useEffectEvent } from "react";
import type { Signal } from "@/lib/api";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import type { LinkChecks } from "@/lib/github-pull-requests";
import {
  type LinkStatusDescription,
  type LinkStatusOf,
  SYNCHRONIZED_INTEGRATIONS,
  type SynchronizedIntegrationId,
} from "@/lib/synchronized-integrations";

export type LinkStatus = Extract<Signal, { kind: "status" }>["value"];

export function describeLinkStatus<Id extends SynchronizedIntegrationId>(
  status: LinkStatusOf<Id>,
): LinkStatusDescription {
  return SYNCHRONIZED_INTEGRATIONS[status.service].describeStatus(status);
}

// The backend records the status and the checks it reads with a page as observations before it
// answers. Reading the database after each page would read it once per link each time a task opens,
// for nothing unless one of them differs from the observed one.
export function useObservationsKeptUpToDate({
  observedStatus,
  observedChecks,
  readStatus,
  readChecks,
  readAt,
}: {
  observedStatus: LinkStatus | undefined;
  observedChecks: LinkChecks | undefined;
  readStatus: LinkStatus | undefined;
  readChecks: LinkChecks | undefined;
  readAt: number;
}): void {
  const queryClient = useQueryClient();
  const readDatabaseAgainOnNewObservation = useEffectEvent(() => {
    const isReadStatusDifferent =
      observedStatus !== undefined &&
      readStatus !== undefined &&
      hashKey([readStatus]) !== hashKey([observedStatus]);
    // Unlike the status, the checks read with the page never stand in for the observed ones.
    const areReadChecksDifferent =
      readChecks !== undefined && hashKey([readChecks]) !== hashKey([observedChecks]);
    if (isReadStatusDifferent || areReadChecksDifferent) {
      void invalidateDatabaseQueries(queryClient);
    }
  });

  // An observation that changes on its own is newer than the page: only a read page counts.
  useEffect(() => {
    readDatabaseAgainOnNewObservation();
  }, [readAt]);
}
