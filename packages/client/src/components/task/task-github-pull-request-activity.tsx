import type { GithubPullRequestReference } from "@hopla/backend/link-addresses";
import { IntegrationLinkActivity } from "@/components/task/task-integration-link-activity";
import type { LinkEvent } from "@/lib/api";
import { getGithubLinkEventSentences } from "@/lib/github-link-events";
import { useGithubPullRequest } from "@/lib/github-pull-requests";
import { describeLinkEvents } from "@/lib/link-events";
import { formatGithubPullRequestReference } from "@/lib/links";

export function GithubPullRequestActivity({
  url,
  reference,
  events,
}: {
  url: string;
  reference: GithubPullRequestReference;
  events: LinkEvent[];
}) {
  const { data: pullRequest, isFetched } = useGithubPullRequest(reference);
  return (
    <IntegrationLinkActivity
      url={url}
      service="github"
      title={pullRequest?.title ?? formatGithubPullRequestReference(reference)}
      isPending={!isFetched}
      sentences={describeLinkEvents(events, getGithubLinkEventSentences)}
    />
  );
}
