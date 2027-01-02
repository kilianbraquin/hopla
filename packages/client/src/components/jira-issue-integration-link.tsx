import { findJiraIssueKey } from "@hopla/backend/link-addresses";
import { JiraIssueDetails } from "@/components/inbox/inbox-jira-issue-details";
import type { IntegrationLink } from "@/components/integration-links";
import { JiraIssueActivity } from "@/components/task/task-jira-issue-activity";
import { JiraIssueLinkRow } from "@/components/task/task-jira-issue-link-row";

export function findJiraIssueIntegrationLink(url: string): IntegrationLink | null {
  const issueKey = findJiraIssueKey(url);
  if (issueKey === null) {
    return null;
  }
  return {
    url,
    renderRow: () => <JiraIssueLinkRow url={url} issueKey={issueKey} />,
    renderActivity: (events) => <JiraIssueActivity url={url} issueKey={issueKey} events={events} />,
    renderTaskSuggestionDetails: () => <JiraIssueDetails url={url} issueKey={issueKey} />,
  };
}
