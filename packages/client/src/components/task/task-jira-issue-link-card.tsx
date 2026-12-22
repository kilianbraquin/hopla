import type { ComponentProps } from "react";
import { ReadLinkCard, type ReadLinkProps } from "@/components/task/task-read-link-card";
import { useJiraIssue } from "@/lib/jira-issues";

export function JiraIssueLinkCard({
  issueKey,
  ...props
}: ReadLinkProps & { issueKey: string } & ComponentProps<"a">) {
  const {
    data: issue,
    isPending,
    dataUpdatedAt,
  } = useJiraIssue(new URL(props.url).hostname, issueKey);
  const isAvailable = issue !== undefined && issue !== null;
  return (
    <ReadLinkCard
      {...props}
      service="jira"
      reference={issueKey}
      isPending={isPending}
      readAt={dataUpdatedAt}
      page={
        isAvailable
          ? {
              title: issue.summary,
              status: { service: "jira", ...issue.status },
            }
          : null
      }
    />
  );
}
