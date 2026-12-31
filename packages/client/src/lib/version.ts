import { queryOptions, useQuery } from "@tanstack/react-query";
import { fetchLatestVersion, fetchReleases, fetchVersion } from "@/lib/api";

export const versionQueryOptions = queryOptions({
  queryKey: ["version"],
  queryFn: fetchVersion,
  // The version only changes when the backend is upgraded, which the refetch on focus picks up.
  refetchInterval: false,
});

// The backend keeps the releases for an hour, which a staleTime of the client would only delay. It
// keeps no failure: while GitHub is out of reach, polling or retrying would have it asked again
// every few seconds.
const KEPT_BY_BACKEND = { refetchInterval: false, retry: false } as const;

export function useLatestVersion(installedVersion: string) {
  return useQuery({
    ...KEPT_BY_BACKEND,
    // Whether the latest version is newer is told of the installed one: an upgrade makes it false.
    queryKey: ["latest-version", installedVersion],
    queryFn: fetchLatestVersion,
  }).data;
}

export const releasesQueryOptions = queryOptions({
  ...KEPT_BY_BACKEND,
  queryKey: ["releases"],
  queryFn: fetchReleases,
});
