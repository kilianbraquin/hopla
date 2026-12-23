import { queryOptions, useQuery } from "@tanstack/react-query";
import { fetchJiraConnection } from "@/lib/api";

const CONNECTION_FRESHNESS_IN_MILLISECONDS = 60_000;

export const jiraConnectionQueryOptions = queryOptions({
  queryKey: ["jira-connection"],
  queryFn: fetchJiraConnection,
  staleTime: CONNECTION_FRESHNESS_IN_MILLISECONDS,
  // An unreachable Jira is a status like another, fresh for as long: it is read again anyway.
  refetchOnReconnect: "always",
  // Each read asks Jira whether it still accepts the token: the polling of the other queries
  // would ask it every few seconds.
  refetchInterval: false,
});

export function useJiraConnection() {
  return useQuery(jiraConnectionQueryOptions);
}
