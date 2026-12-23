import { cn } from "cn";
import {
  TaskSuggestionDetail,
  TaskSuggestionDetails,
} from "@/components/inbox/inbox-task-suggestion-details";
import type { JiraIssue } from "@/lib/api";
import { isFirstReadPending } from "@/lib/first-reads";
import { useJiraIssue } from "@/lib/jira-issues";
import { describeLinkStatus } from "@/lib/link-statuses";

function JiraIssueStatus({ status }: { status: JiraIssue["status"] }) {
  const { label, className, Icon } = describeLinkStatus({ service: "jira", ...status });
  return (
    <TaskSuggestionDetail>
      <Icon className={cn("size-3.5", className)} aria-hidden />
      {label}
    </TaskSuggestionDetail>
  );
}

export function JiraIssueDetails({ url, issueKey }: { url: string; issueKey: string }) {
  const issueQuery = useJiraIssue(new URL(url).hostname, issueKey);
  const { data: issue } = issueQuery;
  return (
    <TaskSuggestionDetails label={issueKey} isPending={isFirstReadPending(issueQuery)}>
      {issue !== undefined && issue !== null && (
        <>
          <TaskSuggestionDetail>{issue.type}</TaskSuggestionDetail>
          <JiraIssueStatus status={issue.status} />
          {issue.priority !== null && <TaskSuggestionDetail>{issue.priority}</TaskSuggestionDetail>}
        </>
      )}
    </TaskSuggestionDetails>
  );
}
