import type { ComponentProps } from "react";
import { ReadLinkRow, type ReadLinkProps } from "@/components/task/task-read-link-row";
import { isFirstReadPending } from "@/lib/first-reads";
import { useJiraIssue } from "@/lib/jira-issues";

export function JiraIssueLinkRow({
  issueKey,
  ...props
}: ReadLinkProps & { issueKey: string } & ComponentProps<"a">) {
  const issueQuery = useJiraIssue(new URL(props.url).hostname, issueKey);
  const { data: issue, dataUpdatedAt } = issueQuery;
  return (
    <ReadLinkRow
      {...props}
      service="jira"
      reference={issueKey}
      isPending={isFirstReadPending(issueQuery)}
      readAt={dataUpdatedAt}
      page={
        issue === undefined || issue === null
          ? issue
          : {
              title: issue.summary,
              status: { service: "jira", ...issue.status },
            }
      }
    />
  );
}
