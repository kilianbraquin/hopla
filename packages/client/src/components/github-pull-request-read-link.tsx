import { findGithubPullRequest } from "@hopla/backend/link-addresses";
import { GithubPullRequestDetails } from "@/components/inbox/inbox-github-pull-request-details";
import type { ReadLink } from "@/components/read-links";
import { GithubPullRequestLinkCard } from "@/components/task/task-github-pull-request-link-card";

export function findGithubPullRequestReadLink(url: string): ReadLink | null {
  const reference = findGithubPullRequest(url);
  if (reference === null) {
    return null;
  }
  return {
    url,
    renderCard: (props) => <GithubPullRequestLinkCard {...props} url={url} reference={reference} />,
    renderTaskSuggestionDetails: () => <GithubPullRequestDetails reference={reference} />,
  };
}
