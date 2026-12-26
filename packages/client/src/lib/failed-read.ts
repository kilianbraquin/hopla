import { notifyManager, type Query, type QueryClient, useQueryClient } from "@tanstack/react-query";
import { useEffect, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { NotFoundError } from "@/lib/api";
import { m } from "@/paraglide/messages.js";

// A query that nothing polls is not read again once the backend is back: its error could keep the
// toast open.
function isPolled(query: Query): boolean {
  return query.observers.some(({ options }) => options.refetchInterval !== false);
}

// With nothing to show, a page already tells that its read failed.
function hasFailedRead(queryClient: QueryClient): boolean {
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

export function useFailedReadToast(): void {
  const queryClient = useQueryClient();
  const isReadFailed = useSyncExternalStore(
    (onStoreChange) =>
      queryClient.getQueryCache().subscribe(notifyManager.batchCalls(onStoreChange)),
    () => hasFailedRead(queryClient),
  );

  useEffect(() => {
    if (!isReadFailed) {
      return;
    }
    const toastId = toast.error(m.latest_data_load_failed(), {
      duration: Infinity,
      dismissible: false,
    });
    return () => {
      toast.dismiss(toastId);
    };
  }, [isReadFailed]);
}
