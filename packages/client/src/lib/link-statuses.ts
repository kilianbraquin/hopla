import { IconMessageCircle, type TablerIcon } from "@tabler/icons-react";
import type { Signal } from "@/lib/api";
import {
  describeGithubChecks,
  GITHUB_PULL_REQUEST_STATUS_CLASS_NAMES,
  GITHUB_PULL_REQUEST_STATUS_ICONS,
  GITHUB_PULL_REQUEST_STATUS_LABELS,
} from "@/lib/github-pull-requests";
import { JIRA_STATUS_CATEGORY_CLASS_NAMES, JIRA_STATUS_CATEGORY_ICONS } from "@/lib/jira-issues";
import { LINK_SERVICES, type SvgIcon } from "@/lib/link-services";
import { m } from "@/paraglide/messages.js";

export type LinkStatus = Extract<Signal, { kind: "status" }>["value"];

type GithubPullRequestStatus = Extract<LinkStatus, { service: "github" }>["status"];

const GITHUB_PULL_REQUEST_STATUS_SIGNAL_LABELS: Record<GithubPullRequestStatus, string> = {
  draft: m.signal_pull_request_draft(),
  reviewNeeded: m.signal_pull_request_review_needed(),
  changesRequested: m.signal_pull_request_changes_requested(),
  approved: m.signal_pull_request_approved(),
  merged: m.signal_pull_request_merged(),
  closed: m.signal_pull_request_closed(),
};

export function describeLinkStatus(status: LinkStatus): {
  label: string;
  className: string;
  Icon: TablerIcon;
} {
  switch (status.service) {
    case "github":
      return {
        label: GITHUB_PULL_REQUEST_STATUS_LABELS[status.status],
        className: GITHUB_PULL_REQUEST_STATUS_CLASS_NAMES[status.status],
        Icon: GITHUB_PULL_REQUEST_STATUS_ICONS[status.status],
      };
    case "jira":
      return {
        label: status.name,
        className: JIRA_STATUS_CATEGORY_CLASS_NAMES[status.category],
        Icon: JIRA_STATUS_CATEGORY_ICONS[status.category],
      };
  }
}

type LinkComments = Extract<Signal, { kind: "comments" }>["value"];

const COMMENTS_SIGNAL_LABELS: Record<LinkComments["service"], string> = {
  github: m.signal_pull_request_comment(),
  jira: m.signal_jira_comment(),
};

type SignalDescription = {
  label: string;
  className: string | undefined;
  Icon: TablerIcon | SvgIcon;
};

function describeStatusSignal(status: LinkStatus): SignalDescription {
  switch (status.service) {
    case "github":
      return {
        label: GITHUB_PULL_REQUEST_STATUS_SIGNAL_LABELS[status.status],
        className: GITHUB_PULL_REQUEST_STATUS_CLASS_NAMES[status.status],
        Icon: GITHUB_PULL_REQUEST_STATUS_ICONS[status.status],
      };
    case "jira":
      // The logo of Jira, not the icon of the category: its circle reads as the status of a task
      // next to the one of a row, and the label already names the status.
      return {
        label: m.signal_jira_status({ status: status.name }),
        className: LINK_SERVICES.jira.iconClassName,
        Icon: LINK_SERVICES.jira.Icon,
      };
  }
}

// The label of a signal tells what is new, where the one of a status names the state of its link.
export function describeSignal(signal: Signal): SignalDescription {
  switch (signal.kind) {
    case "status":
      return describeStatusSignal(signal.value);
    case "comments":
      return {
        label: COMMENTS_SIGNAL_LABELS[signal.value.service],
        className: "text-muted-foreground",
        Icon: IconMessageCircle,
      };
    case "checks":
      return describeGithubChecks(signal.value.state);
  }
}
