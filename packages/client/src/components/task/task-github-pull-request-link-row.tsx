import type { GithubPullRequestReference } from "@hopla/backend/link-addresses";
import type { ComponentProps } from "react";
import { ReadLinkRow, type ReadLinkProps } from "@/components/task/task-read-link-row";
import { UnreachableError } from "@/lib/api";
import { GITHUB_PULL_REQUEST_PART_LABELS, useGithubPullRequest } from "@/lib/github-pull-requests";
import { findGithubPullRequestPart, formatGithubPullRequestReference } from "@/lib/links";

export function GithubPullRequestLinkRow({
  reference,
  ...props
}: ReadLinkProps & { reference: GithubPullRequestReference } & ComponentProps<"a">) {
  const { data: pullRequest, isPending, error, dataUpdatedAt } = useGithubPullRequest(reference);
  const repositoryAndNumber = formatGithubPullRequestReference(reference);
  const part = findGithubPullRequestPart(props.url);
  const repositoryNumberAndPart =
    part === null
      ? repositoryAndNumber
      : `${repositoryAndNumber} · ${GITHUB_PULL_REQUEST_PART_LABELS[part]}`;
  const isAvailable = pullRequest !== undefined && pullRequest !== null;
  return (
    <ReadLinkRow
      {...props}
      service="github"
      reference={repositoryNumberAndPart}
      isPending={isPending}
      isUnreachable={error instanceof UnreachableError}
      readAt={dataUpdatedAt}
      page={
        isAvailable
          ? {
              title: pullRequest.title,
              status: { service: "github", status: pullRequest.status },
              checks: { service: "github", state: pullRequest.checksState },
            }
          : null
      }
    />
  );
}
