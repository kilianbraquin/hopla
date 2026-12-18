import { useQuery } from "@tanstack/react-query";
import { fetchGithubConnection } from "@/lib/api";

export function useGithubConnection() {
  return useQuery({
    queryKey: ["github-connection"],
    queryFn: fetchGithubConnection,
    // Each read runs gh and asks GitHub whether it still accepts the token: the polling of
    // the other queries would do it every few seconds.
    refetchInterval: false,
  });
}
