import { notifyManager, type Query, type QueryClient, useQueryClient } from "@tanstack/react-query";
import { useEffect, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { NotFoundError } from "@/lib/api";
import { m } from "@/paraglide/messages.js";

// The failure of a query that nothing polls would outlast the one of the backend.
function isPolled(query: Query): boolean {
  return query.observers.some(({ options }) => options.refetchInterval !== false);
}

// A page tells itself that a read failed when it has nothing to show.
function hasFailedRefresh(queryClient: QueryClient): boolean {
  return queryClient
    .getQueryCache()
    .findAll({ type: "active", predicate: isPolled })
    .some(
      ({ state }) =>
        state.status === "error" &&
        state.data !== undefined &&
        !(state.error instanceof NotFoundError),
    );
}

export function useFailedRefreshToast(): void {
  const queryClient = useQueryClient();
  const isRefreshFailed = useSyncExternalStore(
    (onStoreChange) =>
      queryClient.getQueryCache().subscribe(notifyManager.batchCalls(onStoreChange)),
    () => hasFailedRefresh(queryClient),
  );

  useEffect(() => {
    if (!isRefreshFailed) {
      return;
    }
    const toastId = toast.error(m.data_refresh_failed(), {
      duration: Infinity,
      dismissible: false,
    });
    return () => {
      toast.dismiss(toastId);
    };
  }, [isRefreshFailed]);
}
