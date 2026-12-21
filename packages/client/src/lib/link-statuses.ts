import type { TablerIcon } from "@tabler/icons-react";
import type { Signal } from "@/lib/api";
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

// The status of a page whose work is over, as the final statuses of a task are.
export function isFinalLinkStatus(status: LinkStatus): boolean {
  switch (status.service) {
    case "github":
      return status.status === "merged" || status.status === "closed";
    case "jira":
      return status.category === "done";
  }
}
