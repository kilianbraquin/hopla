import type { GithubPullRequest } from "@/lib/api";
import {
  GITHUB_PULL_REQUEST_STATUS_CLASS_NAMES,
  GITHUB_PULL_REQUEST_STATUS_ICONS,
  GITHUB_PULL_REQUEST_STATUS_LABELS,
  GITHUB_PULL_REQUEST_STATUS_TINT_CLASS_NAMES,
} from "@/lib/github-pull-requests";
import type { SynchronizedIntegration } from "@/lib/synchronized-integrations";
import { m } from "@/paraglide/messages.js";

const STATUS_SIGNAL_LABELS: Record<GithubPullRequest["status"], string> = {
  draft: m.signal_pull_request_draft(),
  reviewNeeded: m.signal_pull_request_review_needed(),
  changesRequested: m.signal_pull_request_changes_requested(),
  approved: m.signal_pull_request_approved(),
  merged: m.signal_pull_request_merged(),
  closed: m.signal_pull_request_closed(),
};

export const GITHUB_SYNCHRONIZED_INTEGRATION: SynchronizedIntegration<"github"> = {
  describeStatus: ({ status }) => ({
    label: GITHUB_PULL_REQUEST_STATUS_LABELS[status],
    className: GITHUB_PULL_REQUEST_STATUS_CLASS_NAMES[status],
    tintClassName: GITHUB_PULL_REQUEST_STATUS_TINT_CLASS_NAMES[status],
    Icon: GITHUB_PULL_REQUEST_STATUS_ICONS[status],
  }),
  describeStatusSignal: ({ status }) => ({
    label: STATUS_SIGNAL_LABELS[status],
    className: GITHUB_PULL_REQUEST_STATUS_CLASS_NAMES[status],
    Icon: GITHUB_PULL_REQUEST_STATUS_ICONS[status],
  }),
  commentsSignalLabel: m.signal_pull_request_comment(),
  taskSuggestionsTitle: m.inbox_pull_requests_to_review(),
  taskSuggestionsDescription: m.inbox_pull_requests_to_review_in_sentence(),
};
