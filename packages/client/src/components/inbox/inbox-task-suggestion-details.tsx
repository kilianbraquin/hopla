import {
  findGithubPullRequest,
  findJiraIssueKey,
  type GithubPullRequestReference,
} from "@hopla/backend/link-addresses";
import { cn } from "cn";
import type { ReactNode } from "react";
import { ChangedLines } from "@/components/task/task-github-pull-request-card";
import { Skeleton } from "@/components/ui/skeleton";
import { useGithubPullRequest } from "@/lib/github-pull-requests";
import { JIRA_STATUS_CATEGORY_CLASS_NAMES, useJiraIssue } from "@/lib/jira-issues";

function DetailsLine({ children }: { children: ReactNode }) {
  return (
    <span className="flex flex-wrap items-center gap-x-1.5 text-xs leading-4 text-muted-foreground">
      {children}
    </span>
  );
}

// The separator stays with the detail it comes before, so that a line that wraps starts with a
// detail and never ends with a separator alone.
function Detail({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <span className="whitespace-nowrap">
      · <span className={cn("inline-flex gap-1", className)}>{children}</span>
    </span>
  );
}

function DetailsSkeleton() {
  return <Skeleton className="h-3 w-32 bg-muted-foreground/20" />;
}

function JiraIssueDetails({ url, issueKey }: { url: string; issueKey: string }) {
  const { data: issue, isPending } = useJiraIssue(new URL(url).hostname, issueKey);
  return (
    <DetailsLine>
      <span className="whitespace-nowrap">{issueKey}</span>
      {isPending && <DetailsSkeleton />}
      {issue !== undefined && issue !== null && (
        <>
          <Detail>{issue.type}</Detail>
          <Detail className={JIRA_STATUS_CATEGORY_CLASS_NAMES[issue.status.category]}>
            {issue.status.name}
          </Detail>
          {issue.priority !== null && <Detail>{issue.priority}</Detail>}
        </>
      )}
    </DetailsLine>
  );
}

function GithubPullRequestDetails({ reference }: { reference: GithubPullRequestReference }) {
  const { data: pullRequest, isPending } = useGithubPullRequest(reference);
  return (
    <DetailsLine>
      <span className="whitespace-nowrap">
        {reference.repository}#{reference.number}
      </span>
      {isPending && <DetailsSkeleton />}
      {pullRequest !== undefined && pullRequest !== null && (
        <>
          {pullRequest.author !== null && <Detail>{pullRequest.author.login}</Detail>}
          <Detail>
            <ChangedLines additions={pullRequest.additions} deletions={pullRequest.deletions} />
          </Detail>
        </>
      )}
    </DetailsLine>
  );
}

export function TaskSuggestionDetails({ url }: { url: string }) {
  const issueKey = findJiraIssueKey(url);
  if (issueKey !== null) {
    return <JiraIssueDetails url={url} issueKey={issueKey} />;
  }
  const reference = findGithubPullRequest(url);
  if (reference !== null) {
    return <GithubPullRequestDetails reference={reference} />;
  }
  return null;
}
