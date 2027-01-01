import {
  IconCheck,
  IconGitMerge,
  IconGitPullRequest,
  IconGitPullRequestClosed,
  IconGitPullRequestDraft,
  IconProgress,
  IconX,
  type TablerIcon,
} from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { fetchGithubPullRequest, type GithubPullRequest } from "@/lib/api";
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

export const GITHUB_PULL_REQUEST_STATUS_ICONS: Record<GithubPullRequest["status"], TablerIcon> = {
  draft: IconGitPullRequestDraft,
  reviewNeeded: IconGitPullRequest,
  changesRequested: IconGitPullRequest,
  approved: IconGitPullRequest,
  merged: IconGitMerge,
  closed: IconGitPullRequestClosed,
};

export type ExistingChecksState = Exclude<GithubPullRequest["checksState"], "none">;

export const GITHUB_CHECKS_CLASS_NAMES: Record<ExistingChecksState, string> = {
  passing: "text-status-done",
  failing: "text-destructive",
  running: "text-muted-foreground",
};

export const GITHUB_CHECKS_ICONS: Record<ExistingChecksState, TablerIcon> = {
  passing: IconCheck,
  failing: IconX,
  running: IconProgress,
};

export const GITHUB_CHECKS_LABELS: Record<ExistingChecksState, string> = {
  passing: m.github_checks_passing(),
  failing: m.github_checks_failing(),
  running: m.github_checks_running(),
};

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
