import { queryOptions, useQuery } from "@tanstack/react-query";
import { fetchJiraConnection } from "@/lib/api";

export const jiraConnectionQueryOptions = queryOptions({
  queryKey: ["jira-connection"],
  queryFn: fetchJiraConnection,
  // Each read asks Jira whether it still accepts the token: the polling of the other queries
  // would ask it every few seconds.
  refetchInterval: false,
});

export function useJiraConnection() {
  return useQuery(jiraConnectionQueryOptions);
}
