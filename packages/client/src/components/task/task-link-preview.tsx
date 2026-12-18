import { findGithubPullRequest, findJiraIssueKey } from "@hopla/backend/link-addresses";
import type { ReactNode } from "react";
import { GithubPullRequestHoverCard } from "@/components/task/task-github-pull-request-card";
import { JiraIssueHoverCard } from "@/components/task/task-jira-issue-card";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useIsIntegrationEnabled } from "@/lib/settings";

export function LinkPreview({ url, children }: { url: string; children: ReactNode }) {
  const isJiraEnabled = useIsIntegrationEnabled("jira");
  const isGithubEnabled = useIsIntegrationEnabled("github");
  const jiraIssueKey = findJiraIssueKey(url);
  const githubPullRequest = findGithubPullRequest(url);
  if (isJiraEnabled && jiraIssueKey !== null) {
    return (
      <JiraIssueHoverCard url={url} issueKey={jiraIssueKey}>
        {children}
      </JiraIssueHoverCard>
    );
  }
  if (isGithubEnabled && githubPullRequest !== null) {
    return (
      <GithubPullRequestHoverCard url={url} reference={githubPullRequest}>
        {children}
      </GithubPullRequestHoverCard>
    );
  }
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent className="break-all">{url}</TooltipContent>
    </Tooltip>
  );
}
