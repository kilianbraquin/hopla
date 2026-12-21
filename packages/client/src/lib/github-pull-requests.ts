import {
  IconCheck,
  IconCircleCheck,
  IconCircleX,
  IconEye,
  IconFileDiff,
  IconGitMerge,
  IconGitPullRequestClosed,
  IconGitPullRequestDraft,
  type TablerIcon,
} from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { fetchGithubPullRequest, type GithubPullRequest, type Signal } from "@/lib/api";
import type { GithubPullRequestReference } from "@hopla/backend/link-addresses";
import type { GithubPullRequestPart } from "@/lib/links";
import { m } from "@/paraglide/messages.js";

const PULL_REQUEST_FRESHNESS_IN_MILLISECONDS = 60_000;

export const GITHUB_PULL_REQUEST_STATUS_LABELS: Record<GithubPullRequest["status"], string> = {
  draft: m.github_pull_request_draft(),
  reviewNeeded: m.github_pull_request_review_needed(),
  changesRequested: m.github_pull_request_changes_requested(),
  approved: m.github_pull_request_approved(),
  merged: m.github_pull_request_merged(),
  closed: m.github_pull_request_closed(),
};

export const GITHUB_PULL_REQUEST_STATUS_CLASS_NAMES: Record<GithubPullRequest["status"], string> = {
  draft: "text-muted-foreground",
  reviewNeeded: "text-status-in-progress",
  changesRequested: "text-destructive",
  approved: "text-status-done",
  merged: "text-github-merged",
  closed: "text-destructive",
};

export const GITHUB_PULL_REQUEST_STATUS_TINT_CLASS_NAMES: Record<
  GithubPullRequest["status"],
  string
> = {
  draft: "bg-foreground/10 text-foreground",
  reviewNeeded: "bg-status-in-progress/15 text-status-in-progress",
  changesRequested: "bg-destructive/15 text-destructive",
  approved: "bg-status-done/15 text-status-done",
  merged: "bg-github-merged/15 text-github-merged",
  closed: "bg-destructive/15 text-destructive",
};

export const GITHUB_PULL_REQUEST_STATUS_ICONS: Record<GithubPullRequest["status"], TablerIcon> = {
  draft: IconGitPullRequestDraft,
  reviewNeeded: IconEye,
  changesRequested: IconFileDiff,
  approved: IconCheck,
  merged: IconGitMerge,
  closed: IconGitPullRequestClosed,
};

type GithubChecksState = Extract<Signal, { kind: "checks" }>["value"]["state"];

export function describeGithubChecks(state: GithubChecksState): {
  label: string;
  className: string;
  Icon: TablerIcon;
} {
  switch (state) {
    case "passing":
      return {
        label: m.github_checks_passing(),
        className: "text-status-done",
        Icon: IconCircleCheck,
      };
    case "failing":
      return { label: m.github_checks_failing(), className: "text-destructive", Icon: IconCircleX };
  }
}

export const GITHUB_PULL_REQUEST_PART_LABELS: Record<GithubPullRequestPart, string> = {
  review: m.github_pull_request_review(),
  comment: m.github_pull_request_comment(),
};

export function useGithubPullRequest({ owner, repository, number }: GithubPullRequestReference) {
  return useQuery({
    queryKey: ["github-pull-request", owner, repository, number],
    queryFn: () => fetchGithubPullRequest(owner, repository, number),
    staleTime: PULL_REQUEST_FRESHNESS_IN_MILLISECONDS,
    // Each read runs gh and asks GitHub: the polling of the other queries would do it every
    // few seconds.
    refetchInterval: false,
  });
}
