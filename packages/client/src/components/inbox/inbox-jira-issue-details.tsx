import { cn } from "cn";
import {
  TaskSuggestionDetail,
  TaskSuggestionDetails,
} from "@/components/inbox/inbox-task-suggestion-details";
import type { JiraIssue } from "@/lib/api";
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
  const { data: issue, isFetched } = useJiraIssue(new URL(url).hostname, issueKey);
  return (
    <TaskSuggestionDetails label={issueKey} isPending={!isFetched}>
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
