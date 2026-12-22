import { findGithubPullRequest } from "@hopla/backend/link-addresses";
import { GithubPullRequestDetails } from "@/components/inbox/inbox-github-pull-request-details";
import type { ReadLink } from "@/components/read-links";
import { GithubPullRequestHoverCard } from "@/components/task/task-github-pull-request-card";
import { GithubPullRequestLinkCard } from "@/components/task/task-github-pull-request-link-card";

export function findGithubPullRequestReadLink(url: string): ReadLink | null {
  const reference = findGithubPullRequest(url);
  if (reference === null) {
    return null;
  }
  return {
    url,
    renderCard: (props) => <GithubPullRequestLinkCard {...props} url={url} reference={reference} />,
    renderHoverCard: ({ observedStatus, children }) => (
      <GithubPullRequestHoverCard
        url={url}
        reference={reference}
        observedStatus={observedStatus?.service === "github" ? observedStatus.status : undefined}
      >
        {children}
      </GithubPullRequestHoverCard>
    ),
    renderTaskSuggestionDetails: () => <GithubPullRequestDetails reference={reference} />,
  };
}
