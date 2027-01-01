import { hashKey, useQueryClient } from "@tanstack/react-query";
import { useEffect, useEffectEvent } from "react";
import type { TaskDetails } from "@/lib/api";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import type { LinkChecks } from "@/lib/github-pull-requests";
import {
  type LinkStatusDescription,
  type LinkStatusOf,
  SYNCHRONIZED_INTEGRATIONS,
  type SynchronizedIntegrationId,
} from "@/lib/synchronized-integrations";

export type LinkStatus = TaskDetails["linkStatuses"][number]["status"];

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
  page,
  readAt,
}: {
  observedStatus: LinkStatus | undefined;
  observedChecks: LinkChecks | undefined;
  page: { status: LinkStatus; checks?: LinkChecks } | null | undefined;
  readAt: number;
}): void {
  const queryClient = useQueryClient();
  const readDatabaseAgainOnNewObservation = useEffectEvent(() => {
    const isPageDifferent =
      page !== null &&
      page !== undefined &&
      hashKey([page.status, page.checks]) !== hashKey([observedStatus, observedChecks]);
    if (isPageDifferent) {
      void invalidateDatabaseQueries(queryClient);
    }
  });

  // An observation that changes on its own is newer than the page: only a read page counts.
  useEffect(() => {
    readDatabaseAgainOnNewObservation();
  }, [readAt]);
}
