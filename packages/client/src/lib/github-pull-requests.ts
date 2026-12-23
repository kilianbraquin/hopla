import {
  IconCheck,
  IconCircleCheck,
  IconCircleDot,
  IconCircleX,
  IconEye,
  IconFileDiff,
  IconGitMerge,
  IconGitPullRequestClosed,
  IconGitPullRequestDraft,
  type TablerIcon,
} from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { fetchGithubPullRequest, type GithubPullRequest, type TaskDetails } from "@/lib/api";
import type { GithubPullRequestReference } from "@hopla/backend/link-addresses";
import type { GithubPullRequestPart } from "@/lib/links";
import { THIRD_PARTY_NETWORK_MODE } from "@/lib/network-modes";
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
  reviewNeeded: IconEye,
  changesRequested: IconFileDiff,
  approved: IconCheck,
  merged: IconGitMerge,
  closed: IconGitPullRequestClosed,
};

export type LinkChecks = TaskDetails["linkChecks"][number]["checks"];

export type ExistingChecksState = Exclude<LinkChecks["state"], "none">;

export const GITHUB_CHECKS_CLASS_NAMES: Record<ExistingChecksState, string> = {
  passing: "text-status-done",
  failing: "text-destructive",
  running: "text-muted-foreground",
};

export const GITHUB_CHECKS_ICONS: Record<ExistingChecksState, TablerIcon> = {
  passing: IconCircleCheck,
  failing: IconCircleX,
  running: IconCircleDot,
};

export const GITHUB_CHECKS_LABELS_IN_SENTENCE: Record<ExistingChecksState, string> = {
  passing: m.github_checks_passing_in_sentence(),
  failing: m.github_checks_failing_in_sentence(),
  running: m.github_checks_running_in_sentence(),
};

export const GITHUB_PULL_REQUEST_PART_LABELS: Record<GithubPullRequestPart, string> = {
  review: m.github_pull_request_review(),
  comment: m.github_pull_request_comment(),
};

export function useGithubPullRequest({ owner, repository, number }: GithubPullRequestReference) {
  return useQuery({
    queryKey: ["github-pull-request", owner, repository, number],
    queryFn: () => fetchGithubPullRequest(owner, repository, number),
    networkMode: THIRD_PARTY_NETWORK_MODE,
    staleTime: PULL_REQUEST_FRESHNESS_IN_MILLISECONDS,
    // Each read runs gh and asks GitHub: the polling of the other queries would do it every
    // few seconds.
    refetchInterval: false,
  });
}
