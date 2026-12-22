import type { TablerIcon } from "@tabler/icons-react";
import { hashKey, useQueryClient } from "@tanstack/react-query";
import { useEffect, useEffectEvent } from "react";
import type { Signal } from "@/lib/api";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import {
  GITHUB_PULL_REQUEST_STATUS_CLASS_NAMES,
  GITHUB_PULL_REQUEST_STATUS_ICONS,
  GITHUB_PULL_REQUEST_STATUS_LABELS,
  GITHUB_PULL_REQUEST_STATUS_TINT_CLASS_NAMES,
} from "@/lib/github-pull-requests";
import {
  JIRA_STATUS_CATEGORY_CLASS_NAMES,
  JIRA_STATUS_CATEGORY_ICONS,
  JIRA_STATUS_CATEGORY_TINT_CLASS_NAMES,
} from "@/lib/jira-issues";

export type LinkStatus = Extract<Signal, { kind: "status" }>["value"];

export function describeLinkStatus(status: LinkStatus): {
  label: string;
  className: string;
  tintClassName: string;
  Icon: TablerIcon;
} {
  switch (status.service) {
    case "github":
      return {
        label: GITHUB_PULL_REQUEST_STATUS_LABELS[status.status],
        className: GITHUB_PULL_REQUEST_STATUS_CLASS_NAMES[status.status],
        tintClassName: GITHUB_PULL_REQUEST_STATUS_TINT_CLASS_NAMES[status.status],
        Icon: GITHUB_PULL_REQUEST_STATUS_ICONS[status.status],
      };
    case "jira":
      return {
        label: status.name,
        className: JIRA_STATUS_CATEGORY_CLASS_NAMES[status.category],
        tintClassName: JIRA_STATUS_CATEGORY_TINT_CLASS_NAMES[status.category],
        Icon: JIRA_STATUS_CATEGORY_ICONS[status.category],
      };
  }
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
