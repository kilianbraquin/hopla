import { useQuery } from "@tanstack/react-query";
import { fetchMachineRepositories } from "@/lib/api";

const MACHINE_REPOSITORIES_FRESHNESS_IN_MILLISECONDS = 60_000;

export function useMachineRepositories() {
  return useQuery({
    queryKey: ["machine-repositories"],
    queryFn: fetchMachineRepositories,
    staleTime: MACHINE_REPOSITORIES_FRESHNESS_IN_MILLISECONDS,
    // Each read looks every clone up on the disk: the polling of the other queries would do it
    // every few seconds.
    refetchInterval: false,
  });
}
