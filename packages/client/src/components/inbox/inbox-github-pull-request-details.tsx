import type { GithubPullRequestReference } from "@hopla/backend/link-addresses";
import {
  TaskSuggestionDetail,
  TaskSuggestionDetails,
} from "@/components/inbox/inbox-task-suggestion-details";
import { ChangedLines } from "@/components/task/task-github-pull-request-card";
import { useGithubPullRequest } from "@/lib/github-pull-requests";
import { formatGithubPullRequestReference } from "@/lib/links";

export function GithubPullRequestDetails({ reference }: { reference: GithubPullRequestReference }) {
  const { data: pullRequest, isPending } = useGithubPullRequest(reference);
  return (
    <TaskSuggestionDetails
      label={formatGithubPullRequestReference(reference)}
      isPending={isPending}
    >
      {pullRequest !== undefined && pullRequest !== null && (
        <>
          {pullRequest.author !== null && (
            <TaskSuggestionDetail>{pullRequest.author.login}</TaskSuggestionDetail>
          )}
          <TaskSuggestionDetail>
            <ChangedLines additions={pullRequest.additions} deletions={pullRequest.deletions} />
          </TaskSuggestionDetail>
        </>
      )}
    </TaskSuggestionDetails>
  );
}
