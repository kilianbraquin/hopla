import { useQuery } from "@tanstack/react-query";
import { fetchGithubConnection } from "@/lib/api";

const CONNECTION_FRESHNESS_IN_MILLISECONDS = 60_000;

export function useGithubConnection() {
  return useQuery({
    queryKey: ["github-connection"],
    queryFn: fetchGithubConnection,
    staleTime: CONNECTION_FRESHNESS_IN_MILLISECONDS,
    // An unreachable GitHub is a status like another, fresh for as long: it is read again anyway.
    refetchOnReconnect: "always",
    // Each read runs gh and asks GitHub whether it still accepts the token: the polling of
    // the other queries would do it every few seconds.
    refetchInterval: false,
  });
}
