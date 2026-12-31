import { queryOptions, skipToken, useQuery } from "@tanstack/react-query";
import { fetchLatestVersion, fetchReleases, fetchVersion } from "@/lib/api";

const versionQueryOptions = queryOptions({
  queryKey: ["version"],
  queryFn: fetchVersion,
  // The version only changes when the backend is upgraded, which the refetch on focus picks up.
  refetchInterval: false,
});

// The backend keeps the releases for an hour, which a staleTime of the client would only delay. It
// keeps no failure: while GitHub is out of reach, polling or retrying would have it asked again
// every few seconds.
const KEPT_BY_BACKEND = { refetchInterval: false, retry: false } as const;

export function useVersions() {
  // `isError` turns false while a failed read is made again, as at each focus of the window: the
  // message would come and go.
  const { data: version, isFetched: isVersionFetched } = useQuery(versionQueryOptions);
  const installedVersion = version?.isInstalledWithHomebrew === true ? version.version : undefined;
  const { data: latestVersion, isFetched: isLatestVersionFetched } = useQuery({
    ...KEPT_BY_BACKEND,
    // Whether the latest version is newer is told of the installed one: an upgrade makes it false.
    queryKey: ["latest-version", installedVersion],
    queryFn: installedVersion === undefined ? skipToken : fetchLatestVersion,
  });
  return {
    version: version?.version,
    latestVersion,
    isFirstReadPending:
      !isVersionFetched || (installedVersion !== undefined && !isLatestVersionFetched),
    hasVersionLoadFailed: isVersionFetched && version === undefined,
    hasLatestVersionLoadFailed: isLatestVersionFetched && latestVersion === undefined,
  };
}

export const releasesQueryOptions = queryOptions({
  ...KEPT_BY_BACKEND,
  queryKey: ["releases"],
  queryFn: fetchReleases,
});
