import { findJiraIssueKey } from "@hopla/backend/link-addresses";
import { JiraIssueDetails } from "@/components/inbox/inbox-jira-issue-details";
import type { ReadLink } from "@/components/read-links";
import { JiraIssueLinkCard } from "@/components/task/task-jira-issue-link-card";

export function findJiraIssueReadLink(url: string): ReadLink | null {
  const issueKey = findJiraIssueKey(url);
  if (issueKey === null) {
    return null;
  }
  return {
    url,
    renderCard: (props) => <JiraIssueLinkCard {...props} url={url} issueKey={issueKey} />,
    renderTaskSuggestionDetails: () => <JiraIssueDetails url={url} issueKey={issueKey} />,
  };
}
