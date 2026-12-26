import {
  type Query,
  type QueryClient,
  subscribeToSnapshot,
  useQueryClient,
} from "@tanstack/react-query";
import { useEffect, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { NotFoundError } from "@/lib/api";
import { isDatabaseQuery } from "@/lib/database-queries";
import { m } from "@/paraglide/messages.js";

// Nothing polls the settings: their failure would outlast the one of the backend.
function isPolledDatabaseQuery(query: Query): boolean {
  return isDatabaseQuery(query) && query.queryKey[0] !== "settings";
}

// A page tells itself that a read failed when it has nothing to show.
function hasFailedRefresh(queryClient: QueryClient): boolean {
  return queryClient
    .getQueryCache()
    .findAll({ type: "active", predicate: isPolledDatabaseQuery })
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
      subscribeToSnapshot(
        (listener) => queryClient.getQueryCache().subscribe(listener),
        onStoreChange,
      ),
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
