import { useQuery } from "@tanstack/react-query";
import { fetchVersion } from "@/lib/api";

export function useVersion(): string | undefined {
  return useQuery({
    queryKey: ["version"],
    queryFn: fetchVersion,
    // The version only changes when the backend restarts, which reloads the page with the new client.
    staleTime: Infinity,
    refetchInterval: false,
  }).data;
}
