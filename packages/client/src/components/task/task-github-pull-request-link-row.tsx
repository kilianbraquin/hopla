import type { GithubPullRequestReference } from "@hopla/backend/link-addresses";
import type { ComponentProps } from "react";
import { ReadLinkRow, type ReadLinkProps } from "@/components/task/task-read-link-row";
import { isFirstReadPending } from "@/lib/first-reads";
import { GITHUB_PULL_REQUEST_PART_LABELS, useGithubPullRequest } from "@/lib/github-pull-requests";
import { findGithubPullRequestPart, formatGithubPullRequestReference } from "@/lib/links";

export function GithubPullRequestLinkRow({
  reference,
  ...props
}: ReadLinkProps & { reference: GithubPullRequestReference } & ComponentProps<"a">) {
  const pullRequestQuery = useGithubPullRequest(reference);
  const { data: pullRequest, dataUpdatedAt } = pullRequestQuery;
  const repositoryAndNumber = formatGithubPullRequestReference(reference);
  const part = findGithubPullRequestPart(props.url);
  const repositoryNumberAndPart =
    part === null
      ? repositoryAndNumber
      : `${repositoryAndNumber} · ${GITHUB_PULL_REQUEST_PART_LABELS[part]}`;
  return (
    <ReadLinkRow
      {...props}
      service="github"
      reference={repositoryNumberAndPart}
      isPending={isFirstReadPending(pullRequestQuery)}
      readAt={dataUpdatedAt}
      page={
        pullRequest === undefined || pullRequest === null
          ? pullRequest
          : {
              title: pullRequest.title,
              status: { service: "github", status: pullRequest.status },
              checks: { service: "github", state: pullRequest.checksState },
            }
      }
    />
  );
}
