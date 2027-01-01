import { queryOptions, skipToken, useQuery } from "@tanstack/react-query";
import { fetchInbox, type Inbox } from "@/lib/api";
import { useEnabledSynchronizedIntegrationIds } from "@/lib/synchronized-integrations";

// The inbox holds what the synchronized integrations tell: it has nothing to show without one.
function useIsInboxAvailable(): boolean {
  return useEnabledSynchronizedIntegrationIds().length > 0;
}

function inboxQueryOptions(isInboxAvailable: boolean) {
  return queryOptions({
    queryKey: ["inbox"],
    queryFn: isInboxAvailable ? fetchInbox : skipToken,
  });
}

export function useInbox(): Inbox | undefined {
  const isInboxAvailable = useIsInboxAvailable();
  const { data: inbox } = useQuery(inboxQueryOptions(isInboxAvailable));
  // The query keeps what it read before the integrations were disabled.
  return isInboxAvailable ? inbox : undefined;
}

export function useHasInboxLoadFailed(): boolean {
  const isInboxAvailable = useIsInboxAvailable();
  // `isError` turns false while the inbox is read again: the message would come and go.
  const { data: inbox, isFetched } = useQuery(inboxQueryOptions(isInboxAvailable));
  return isInboxAvailable && isFetched && inbox === undefined;
}
