import {
  TaskSuggestionDetail,
  TaskSuggestionDetails,
} from "@/components/inbox/inbox-task-suggestion-details";
import { useJiraIssue } from "@/lib/jira-issues";

export function JiraIssueDetails({ url, issueKey }: { url: string; issueKey: string }) {
  const { data: issue, isFetched } = useJiraIssue(new URL(url).hostname, issueKey);
  return (
    <TaskSuggestionDetails label={issueKey} isPending={!isFetched}>
      {issue !== undefined && issue !== null && (
        <>
          <TaskSuggestionDetail>{issue.status.name}</TaskSuggestionDetail>
          {issue.priority !== null && <TaskSuggestionDetail>{issue.priority}</TaskSuggestionDetail>}
        </>
      )}
    </TaskSuggestionDetails>
  );
}
