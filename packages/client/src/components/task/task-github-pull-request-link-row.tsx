import type { GithubPullRequestReference } from "@hopla/backend/link-addresses";
import { cn } from "cn";
import type { ComponentProps } from "react";
import { IntegrationLinkRow } from "@/components/task/task-integration-link-row";
import {
  type ExistingChecksState,
  GITHUB_CHECKS_CLASS_NAMES,
  GITHUB_CHECKS_ICONS,
  GITHUB_CHECKS_LABELS,
  GITHUB_PULL_REQUEST_PART_LABELS,
  GITHUB_PULL_REQUEST_STATUS_CLASS_NAMES,
  GITHUB_PULL_REQUEST_STATUS_ICONS,
  GITHUB_PULL_REQUEST_STATUS_LABELS,
  useGithubPullRequest,
} from "@/lib/github-pull-requests";
import { findGithubPullRequestPart, formatGithubPullRequestReference } from "@/lib/links";

function ChecksLine({ state }: { state: ExistingChecksState }) {
  const Icon = GITHUB_CHECKS_ICONS[state];
  return (
    <span className="flex gap-1.5 text-xs text-muted-foreground">
      <span className="flex h-4 shrink-0 items-center">
        <Icon className={cn("size-3.5", GITHUB_CHECKS_CLASS_NAMES[state])} aria-hidden />
      </span>
      <span className="min-w-0 wrap-break-word">{GITHUB_CHECKS_LABELS[state]}</span>
    </span>
  );
}

export function GithubPullRequestLinkRow({
  reference,
  ...props
}: { url: string; reference: GithubPullRequestReference } & ComponentProps<"a">) {
  const { data: pullRequest, isFetched } = useGithubPullRequest(reference);
  const repositoryAndNumber = formatGithubPullRequestReference(reference);
  const part = findGithubPullRequestPart(props.url);
  const repositoryNumberAndPart =
    part === null
      ? repositoryAndNumber
      : `${repositoryAndNumber} · ${GITHUB_PULL_REQUEST_PART_LABELS[part]}`;
  const checksState = pullRequest?.checksState ?? "none";
  return (
    <IntegrationLinkRow
      {...props}
      service="github"
      reference={repositoryNumberAndPart}
      isPending={!isFetched}
      page={
        pullRequest === undefined || pullRequest === null
          ? null
          : {
              title: pullRequest.title,
              status: {
                label: GITHUB_PULL_REQUEST_STATUS_LABELS[pullRequest.status],
                className: GITHUB_PULL_REQUEST_STATUS_CLASS_NAMES[pullRequest.status],
                IconReplacingLogo: GITHUB_PULL_REQUEST_STATUS_ICONS[pullRequest.status],
              },
            }
      }
    >
      {checksState !== "none" && <ChecksLine state={checksState} />}
    </IntegrationLinkRow>
  );
}
