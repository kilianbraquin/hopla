import { queryOptions, useQuery } from "@tanstack/react-query";
import { fetchLatestVersion, fetchVersion } from "@/lib/api";
import { THIRD_PARTY_NETWORK_MODE } from "@/lib/network-modes";

export const versionQueryOptions = queryOptions({
  queryKey: ["version"],
  queryFn: fetchVersion,
  // The version only changes when the backend is upgraded, which the refetch on focus picks up.
  refetchInterval: false,
});

// The backend keeps the latest release for an hour, which a staleTime of the client would only
// delay. It keeps no failure: while GitHub refuses the requests without a token or is out of
// reach, polling or retrying would have it asked again every few seconds.
export function useLatestVersion() {
  return useQuery({
    queryKey: ["latest-version"],
    queryFn: fetchLatestVersion,
    networkMode: THIRD_PARTY_NETWORK_MODE,
    refetchInterval: false,
    retry: false,
  }).data;
}
