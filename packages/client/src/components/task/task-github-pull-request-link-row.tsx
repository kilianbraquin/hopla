import type { GithubPullRequestReference } from "@hopla/backend/link-addresses";
import type { ComponentProps } from "react";
import { IntegrationLinkRow } from "@/components/task/task-integration-link-row";
import {
  GITHUB_PULL_REQUEST_PART_LABELS,
  GITHUB_PULL_REQUEST_STATUS_CLASS_NAMES,
  GITHUB_PULL_REQUEST_STATUS_ICONS,
  GITHUB_PULL_REQUEST_STATUS_LABELS,
  useGithubPullRequest,
} from "@/lib/github-pull-requests";
import { findGithubPullRequestPart, formatGithubPullRequestReference } from "@/lib/links";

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
    />
  );
}
