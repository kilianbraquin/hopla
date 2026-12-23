import type { GithubPullRequestReference } from "@hopla/backend/link-addresses";
import {
  TaskSuggestionDetail,
  TaskSuggestionDetails,
} from "@/components/inbox/inbox-task-suggestion-details";
import { isFirstReadPending } from "@/lib/first-reads";
import { useGithubPullRequest } from "@/lib/github-pull-requests";
import { formatGithubPullRequestReference } from "@/lib/links";
import { getLocale } from "@/paraglide/runtime.js";

const lineCountFormat = new Intl.NumberFormat(getLocale());

function ChangedLines({ additions, deletions }: { additions: number; deletions: number }) {
  return (
    <>
      <span className="text-status-done">+{lineCountFormat.format(additions)}</span>
      <span className="text-destructive">−{lineCountFormat.format(deletions)}</span>
    </>
  );
}

export function GithubPullRequestDetails({ reference }: { reference: GithubPullRequestReference }) {
  const pullRequestQuery = useGithubPullRequest(reference);
  const { data: pullRequest } = pullRequestQuery;
  return (
    <TaskSuggestionDetails
      label={formatGithubPullRequestReference(reference)}
      isPending={isFirstReadPending(pullRequestQuery)}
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
