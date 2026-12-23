import { useQuery } from "@tanstack/react-query";
import { fetchGithubConnection } from "@/lib/api";
import { THIRD_PARTY_NETWORK_MODE } from "@/lib/network-modes";

const CONNECTION_FRESHNESS_IN_MILLISECONDS = 60_000;

export function useGithubConnection() {
  return useQuery({
    queryKey: ["github-connection"],
    queryFn: fetchGithubConnection,
    networkMode: THIRD_PARTY_NETWORK_MODE,
    staleTime: CONNECTION_FRESHNESS_IN_MILLISECONDS,
    // Each read runs gh and asks GitHub whether it still accepts the token: the polling of
    // the other queries would do it every few seconds.
    refetchInterval: false,
  });
}
