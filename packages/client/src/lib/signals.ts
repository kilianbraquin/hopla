import { IconMessageCircle, type TablerIcon } from "@tabler/icons-react";
import type { GithubPullRequest, Signal } from "@/lib/api";
import { describeGithubChecks } from "@/lib/github-pull-requests";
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

function describeStatusSignalLabel(status: LinkStatus): string {
  switch (status.service) {
    case "github":
      return GITHUB_PULL_REQUEST_STATUS_SIGNAL_LABELS[status.status];
    case "jira":
      return m.signal_jira_status({ status: status.name });
  }
}

// The label of a signal tells what is new, where the one of a status names the state of its link.
export function describeSignal(signal: Signal): {
  label: string;
  className: string;
  Icon: TablerIcon;
} {
  switch (signal.kind) {
    case "status":
      return {
        ...describeLinkStatus(signal.value),
        label: describeStatusSignalLabel(signal.value),
      };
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
