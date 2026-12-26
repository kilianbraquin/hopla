import { findGithubPullRequest } from "@hopla/backend/link-addresses";
import { GithubPullRequestDetails } from "@/components/inbox/inbox-github-pull-request-details";
import type { ReadLink } from "@/components/read-links";
import { GithubPullRequestLinkRow } from "@/components/task/task-github-pull-request-link-row";

export function findGithubPullRequestReadLink(url: string): ReadLink | null {
  const reference = findGithubPullRequest(url);
  if (reference === null) {
    return null;
  }
  return {
    integrationId: "github",
    url,
    renderRow: (props) => <GithubPullRequestLinkRow {...props} url={url} reference={reference} />,
    renderTaskSuggestionDetails: () => <GithubPullRequestDetails reference={reference} />,
  };
}
