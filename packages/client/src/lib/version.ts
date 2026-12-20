import { queryOptions } from "@tanstack/react-query";
import { fetchLatestVersion, fetchVersion } from "@/lib/api";

const LATEST_VERSION_FRESHNESS_IN_MILLISECONDS = 60 * 60 * 1000;

export const versionQueryOptions = queryOptions({
  queryKey: ["version"],
  queryFn: fetchVersion,
  // The version only changes when the backend is upgraded, which the refetch on focus picks up.
  refetchInterval: false,
});

export const latestVersionQueryOptions = queryOptions({
  queryKey: ["latest-version"],
  queryFn: fetchLatestVersion,
  staleTime: LATEST_VERSION_FRESHNESS_IN_MILLISECONDS,
  // The backend keeps the latest release for an hour: the polling of the other queries would only
  // read it again.
  refetchInterval: false,
});
