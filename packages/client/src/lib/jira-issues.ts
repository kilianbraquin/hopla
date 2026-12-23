import { IconCircle, IconCircleCheck, IconCircleDot, type TablerIcon } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { fetchJiraIssue, type JiraIssue } from "@/lib/api";
import { THIRD_PARTY_NETWORK_MODE } from "@/lib/network-modes";

const ISSUE_FRESHNESS_IN_MILLISECONDS = 60_000;

export const JIRA_STATUS_CATEGORY_CLASS_NAMES: Record<JiraIssue["status"]["category"], string> = {
  new: "text-muted-foreground",
  undefined: "text-muted-foreground",
  indeterminate: "text-jira-in-progress",
  done: "text-status-done",
};

export const JIRA_STATUS_CATEGORY_ICONS: Record<JiraIssue["status"]["category"], TablerIcon> = {
  new: IconCircle,
  undefined: IconCircle,
  indeterminate: IconCircleDot,
  done: IconCircleCheck,
};

export function useJiraIssue(site: string, key: string) {
  return useQuery({
    queryKey: ["jira-issue", site, key],
    queryFn: () => fetchJiraIssue(site, key),
    networkMode: THIRD_PARTY_NETWORK_MODE,
    staleTime: ISSUE_FRESHNESS_IN_MILLISECONDS,
    // Each read asks Jira: the polling of the other queries would ask it every few seconds.
    refetchInterval: false,
  });
}
