import { findGithubPullRequest } from "@hopla/backend/link-addresses";
import { GithubPullRequestDetails } from "@/components/inbox/inbox-github-pull-request-details";
import type { IntegrationLink } from "@/components/integration-links";
import { GithubPullRequestActivity } from "@/components/task/task-github-pull-request-activity";
import { GithubPullRequestLinkRow } from "@/components/task/task-github-pull-request-link-row";

export function findGithubPullRequestIntegrationLink(url: string): IntegrationLink | null {
  const reference = findGithubPullRequest(url);
  if (reference === null) {
    return null;
  }
  return {
    url,
    renderRow: () => <GithubPullRequestLinkRow url={url} reference={reference} />,
    renderActivity: (events) => (
      <GithubPullRequestActivity url={url} reference={reference} events={events} />
    ),
    renderTaskSuggestionDetails: () => <GithubPullRequestDetails reference={reference} />,
  };
}
