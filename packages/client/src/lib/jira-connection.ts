import { queryOptions, useQuery } from "@tanstack/react-query";
import { fetchJiraConnection } from "@/lib/api";
import { THIRD_PARTY_NETWORK_MODE } from "@/lib/network-modes";

const CONNECTION_FRESHNESS_IN_MILLISECONDS = 60_000;

export const jiraConnectionQueryOptions = queryOptions({
  queryKey: ["jira-connection"],
  queryFn: fetchJiraConnection,
  networkMode: THIRD_PARTY_NETWORK_MODE,
  staleTime: CONNECTION_FRESHNESS_IN_MILLISECONDS,
  // Each read asks Jira whether it still accepts the token: the polling of the other queries
  // would ask it every few seconds.
  refetchInterval: false,
});

export function useJiraConnection() {
  return useQuery(jiraConnectionQueryOptions);
}
