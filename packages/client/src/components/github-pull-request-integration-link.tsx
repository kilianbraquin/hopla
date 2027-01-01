import { findGithubPullRequest } from "@hopla/backend/link-addresses";
import { GithubPullRequestDetails } from "@/components/inbox/inbox-github-pull-request-details";
import type { IntegrationLink } from "@/components/integration-links";
import { GithubPullRequestLinkRow } from "@/components/task/task-github-pull-request-link-row";

export function findGithubPullRequestIntegrationLink(url: string): IntegrationLink | null {
  const reference = findGithubPullRequest(url);
  if (reference === null) {
    return null;
  }
  return {
    url,
    renderRow: () => <GithubPullRequestLinkRow url={url} reference={reference} />,
    renderTaskSuggestionDetails: () => <GithubPullRequestDetails reference={reference} />,
  };
}
