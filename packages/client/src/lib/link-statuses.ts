import type { TablerIcon } from "@tabler/icons-react";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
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

function isSameLinkStatus(status: LinkStatus, otherStatus: LinkStatus): boolean {
  switch (status.service) {
    case "github":
      return otherStatus.service === "github" && status.status === otherStatus.status;
    case "jira":
      return (
        otherStatus.service === "jira" &&
        status.name === otherStatus.name &&
        status.category === otherStatus.category
      );
  }
}

// The backend records the status it reads with a page as an observation before it answers: the
// database has nothing new to tell of the link unless that status differs from the observed one.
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
  const isReadStatusDifferent =
    observedStatus !== undefined &&
    readStatus !== undefined &&
    !isSameLinkStatus(readStatus, observedStatus);

  // Each read counts: two reads in a row can both differ from the observed status.
  useEffect(() => {
    if (isReadStatusDifferent) {
      void invalidateDatabaseQueries(queryClient);
    }
  }, [isReadStatusDifferent, readAt, queryClient]);
}
