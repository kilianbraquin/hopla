import { IntegrationLinkActivity } from "@/components/task/task-integration-link-activity";
import type { LinkEvent } from "@/lib/api";
import { useJiraIssue } from "@/lib/jira-issues";
import { describeJiraLinkEvents } from "@/lib/jira-link-events";

export function JiraIssueActivity({
  url,
  issueKey,
  events,
}: {
  url: string;
  issueKey: string;
  events: LinkEvent[];
}) {
  const { data: issue, isFetched } = useJiraIssue(new URL(url).hostname, issueKey);
  return (
    <IntegrationLinkActivity
      url={url}
      service="jira"
      title={issue?.summary ?? issueKey}
      isPending={!isFetched}
      sentences={describeJiraLinkEvents(events)}
    />
  );
}
