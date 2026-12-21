import {
  findGithubPullRequest,
  findJiraIssueKey,
  type GithubPullRequestReference,
} from "@hopla/backend/link-addresses";
import { cn } from "cn";
import type { ReactNode } from "react";
import { ChangedLines } from "@/components/task/task-github-pull-request-card";
import { LINK_SKELETON_CLASS_NAME } from "@/components/task/task-read-links";
import { Skeleton } from "@/components/ui/skeleton";
import type { JiraIssue } from "@/lib/api";
import { useGithubPullRequest } from "@/lib/github-pull-requests";
import { useJiraIssue } from "@/lib/jira-issues";
import { describeLinkStatus } from "@/lib/link-statuses";
import { recognizeLink } from "@/lib/links";

function DetailsLine({ children }: { children: ReactNode }) {
  return (
    <span className="flex flex-wrap items-center gap-x-1.5 text-xs leading-4 text-muted-foreground">
      {children}
    </span>
  );
}

// The separator stays with the detail it comes before, so that a line that wraps starts with a
// detail and never ends with a separator alone.
function Detail({ children }: { children: ReactNode }) {
  return (
    <span className="whitespace-nowrap">
      · <span className="inline-flex items-center gap-1">{children}</span>
    </span>
  );
}

function DetailsSkeleton() {
  return <Skeleton className={cn("h-3 w-32", LINK_SKELETON_CLASS_NAME)} />;
}

function JiraIssueStatus({ status }: { status: JiraIssue["status"] }) {
  const { label, className, Icon } = describeLinkStatus({ service: "jira", ...status });
  return (
    <Detail>
      <Icon className={cn("size-3.5", className)} aria-hidden />
      {label}
    </Detail>
  );
}

function JiraIssueDetails({
  url,
  issueKey,
  label,
}: {
  url: string;
  issueKey: string;
  label: string;
}) {
  const { data: issue, isPending } = useJiraIssue(new URL(url).hostname, issueKey);
  return (
    <DetailsLine>
      <span className="whitespace-nowrap">{label}</span>
      {isPending && <DetailsSkeleton />}
      {issue !== undefined && issue !== null && (
        <>
          <Detail>{issue.type}</Detail>
          <JiraIssueStatus status={issue.status} />
          {issue.priority !== null && <Detail>{issue.priority}</Detail>}
        </>
      )}
    </DetailsLine>
  );
}

function GithubPullRequestDetails({
  reference,
  label,
}: {
  reference: GithubPullRequestReference;
  label: string;
}) {
  const { data: pullRequest, isPending } = useGithubPullRequest(reference);
  return (
    <DetailsLine>
      <span className="whitespace-nowrap">{label}</span>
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
  const recognizedLink = recognizeLink(url);
  if (recognizedLink === null) {
    return null;
  }
  const issueKey = findJiraIssueKey(url);
  if (issueKey !== null) {
    return <JiraIssueDetails url={url} issueKey={issueKey} label={recognizedLink.label} />;
  }
  const reference = findGithubPullRequest(url);
  if (reference !== null) {
    return <GithubPullRequestDetails reference={reference} label={recognizedLink.label} />;
  }
  return null;
}
