import { IconMessageCircle } from "@tabler/icons-react";
import type { GithubPullRequest, Signal } from "@/lib/api";
import { describeGithubChecks } from "@/lib/github-pull-requests";
import { LINK_SERVICES } from "@/lib/link-services";
import { describeLinkStatus, type LinkStatus } from "@/lib/link-statuses";
import { m } from "@/paraglide/messages.js";

const GITHUB_PULL_REQUEST_STATUS_SIGNAL_LABELS: Record<GithubPullRequest["status"], string> = {
  draft: m.signal_pull_request_draft(),
  reviewNeeded: m.signal_pull_request_review_needed(),
  changesRequested: m.signal_pull_request_changes_requested(),
  approved: m.signal_pull_request_approved(),
  merged: m.signal_pull_request_merged(),
  closed: m.signal_pull_request_closed(),
};

type LinkComments = Extract<Signal, { kind: "comments" }>["value"];

const COMMENTS_SIGNAL_LABELS: Record<LinkComments["service"], string> = {
  github: m.signal_pull_request_comment(),
  jira: m.signal_jira_comment(),
};

function describeStatusSignal(status: LinkStatus) {
  switch (status.service) {
    case "github":
      return {
        ...describeLinkStatus(status),
        label: GITHUB_PULL_REQUEST_STATUS_SIGNAL_LABELS[status.status],
      };
    case "jira":
      // The logo of Jira, not the icon of the category of the status: its circle reads as the
      // status of a task next to the one of its row, and the label already names the status.
      return {
        label: m.signal_jira_status({ status: status.name }),
        className: LINK_SERVICES.jira.iconClassName,
        Icon: LINK_SERVICES.jira.Icon,
      };
  }
}

// The label of a signal tells what is new, where the one of a status names the state of its link.
export function describeSignal(signal: Signal) {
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
