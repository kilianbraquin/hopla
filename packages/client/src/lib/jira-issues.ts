import { useQuery } from "@tanstack/react-query";
import { fetchJiraIssue, type JiraIssue } from "@/lib/api";

const ISSUE_FRESHNESS_IN_MILLISECONDS = 60_000;

export const JIRA_STATUS_CATEGORY_CLASS_NAMES: Record<JiraIssue["status"]["category"], string> = {
  new: "text-muted-foreground",
  undefined: "text-muted-foreground",
  indeterminate: "text-jira-in-progress",
  done: "text-status-done",
};

export function useJiraIssue(site: string, key: string) {
  return useQuery({
    queryKey: ["jira-issue", site, key],
    queryFn: () => fetchJiraIssue(site, key),
    staleTime: ISSUE_FRESHNESS_IN_MILLISECONDS,
    // Each read asks Jira: the polling of the other queries would ask it every few seconds.
    refetchInterval: false,
  });
}
