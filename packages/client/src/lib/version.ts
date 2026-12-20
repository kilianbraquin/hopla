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
  // Without a token, GitHub answers 60 requests an hour from the machine: the polling of the
  // other queries would spend them in minutes.
  refetchInterval: false,
});
