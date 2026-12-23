import type { ComponentProps } from "react";
import { ReadLinkRow, type ReadLinkProps } from "@/components/task/task-read-link-row";
import { UnreachableError } from "@/lib/api";
import { useJiraIssue } from "@/lib/jira-issues";

export function JiraIssueLinkRow({
  issueKey,
  ...props
}: ReadLinkProps & { issueKey: string } & ComponentProps<"a">) {
  const {
    data: issue,
    isPending,
    error,
    dataUpdatedAt,
  } = useJiraIssue(new URL(props.url).hostname, issueKey);
  const isAvailable = issue !== undefined && issue !== null;
  return (
    <ReadLinkRow
      {...props}
      service="jira"
      reference={issueKey}
      isPending={isPending}
      isUnreachable={error instanceof UnreachableError}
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
