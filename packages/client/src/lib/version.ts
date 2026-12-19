import { queryOptions } from "@tanstack/react-query";
import { fetchVersion } from "@/lib/api";

export const versionQueryOptions = queryOptions({
  queryKey: ["version"],
  queryFn: fetchVersion,
  // The version only changes when the backend is upgraded, which the refetch on focus picks up.
  refetchInterval: false,
});
