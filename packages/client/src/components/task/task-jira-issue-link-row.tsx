import type { ComponentProps } from "react";
import { ReadLinkRow } from "@/components/task/task-read-link-row";
import { JIRA_STATUS_CATEGORY_CLASS_NAMES, useJiraIssue } from "@/lib/jira-issues";

export function JiraIssueLinkRow({
  issueKey,
  ...props
}: { url: string; issueKey: string } & ComponentProps<"a">) {
  const { data: issue, isFetched } = useJiraIssue(new URL(props.url).hostname, issueKey);
  return (
    <ReadLinkRow
      {...props}
      service="jira"
      reference={issueKey}
      isPending={!isFetched}
      page={
        issue === undefined || issue === null
          ? null
          : {
              title: issue.summary,
              status: {
                label: issue.status.name,
                className: JIRA_STATUS_CATEGORY_CLASS_NAMES[issue.status.category],
              },
            }
      }
    />
  );
}
