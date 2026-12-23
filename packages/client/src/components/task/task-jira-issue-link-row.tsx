import type { ComponentProps } from "react";
import { ReadLinkRow, type ReadLinkProps } from "@/components/task/task-read-link-row";
import { useJiraIssue } from "@/lib/jira-issues";

export function JiraIssueLinkRow({
  issueKey,
  ...props
}: ReadLinkProps & { issueKey: string } & ComponentProps<"a">) {
  const {
    data: issue,
    isFetched,
    dataUpdatedAt,
  } = useJiraIssue(new URL(props.url).hostname, issueKey);
  return (
    <ReadLinkRow
      {...props}
      service="jira"
      reference={issueKey}
      isPending={!isFetched}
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
