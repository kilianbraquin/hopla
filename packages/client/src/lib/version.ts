import { queryOptions, useQuery } from "@tanstack/react-query";
import { fetchLatestVersion, fetchVersion } from "@/lib/api";

export const versionQueryOptions = queryOptions({
  queryKey: ["version"],
  queryFn: fetchVersion,
  // The version only changes when the backend is upgraded, which the refetch on focus picks up.
  refetchInterval: false,
});

// The backend keeps the latest release for an hour, which a staleTime of the client would only
// delay. It keeps no failure: while GitHub refuses the requests without a token or is out of
// reach, polling or retrying would have it asked again every few seconds.
export function useLatestVersion(installedVersion: string) {
  return useQuery({
    // Whether the latest version is newer is told of the installed one: an upgrade makes it false.
    queryKey: ["latest-version", installedVersion],
    queryFn: fetchLatestVersion,
    refetchInterval: false,
    retry: false,
  }).data;
}
