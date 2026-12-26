import { findJiraIssueKey } from "@hopla/backend/link-addresses";
import { JiraIssueDetails } from "@/components/inbox/inbox-jira-issue-details";
import type { ReadLink } from "@/components/read-links";
import { JiraIssueLinkRow } from "@/components/task/task-jira-issue-link-row";

export function findJiraIssueReadLink(url: string): ReadLink | null {
  const issueKey = findJiraIssueKey(url);
  if (issueKey === null) {
    return null;
  }
  return {
    url,
    renderRow: (props) => <JiraIssueLinkRow {...props} url={url} issueKey={issueKey} />,
    renderTaskSuggestionDetails: () => <JiraIssueDetails url={url} issueKey={issueKey} />,
    suggestedTaskTitle: null,
  };
}
