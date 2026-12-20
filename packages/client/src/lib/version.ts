import { queryOptions } from "@tanstack/react-query";
import { fetchLatestVersion, fetchVersion } from "@/lib/api";

export const versionQueryOptions = queryOptions({
  queryKey: ["version"],
  queryFn: fetchVersion,
  // The version only changes when the backend is upgraded, which the refetch on focus picks up.
  refetchInterval: false,
});

// The backend keeps the latest release for an hour, which a staleTime of the client would only
// delay. It keeps no failure: while GitHub refuses the requests without a token or is out of
// reach, polling would have it asked again every few seconds.
export const latestVersionQueryOptions = queryOptions({
  queryKey: ["latest-version"],
  queryFn: fetchLatestVersion,
  refetchInterval: false,
});
