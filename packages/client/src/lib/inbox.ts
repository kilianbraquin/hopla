import {
  queryOptions,
  skipToken,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  fetchInbox,
  type Inbox,
  type Signal,
  type SignaledTask,
  type TaskSummary,
  updateSeenLinkObservations,
} from "@/lib/api";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import { useEnabledSynchronizedIntegrationIds } from "@/lib/synchronized-integrations";
import { m } from "@/paraglide/messages.js";

// The inbox holds what the synchronized integrations tell: it has nothing to show without one.
export function useIsInboxAvailable(): boolean {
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

// A first read that fails is no longer waited for: a page shows what it can without the inbox.
export function useIsInboxFirstReadPending(): boolean {
  const isInboxAvailable = useIsInboxAvailable();
  const { isFetched, failureCount } = useQuery(inboxQueryOptions(isInboxAvailable));
  return isInboxAvailable && !isFetched && failureCount === 0;
}

export function useHasInboxLoadFailed(): boolean {
  const isInboxAvailable = useIsInboxAvailable();
  // `isError` turns false while the inbox is read again: the message would come and go.
  const { data: inbox, isFetched } = useQuery(inboxQueryOptions(isInboxAvailable));
  return isInboxAvailable && isFetched && inbox === undefined;
}

function markSignalsSeen(signals: Signal[]): Promise<void> {
  return updateSeenLinkObservations(
    signals.map(({ linkId, kind, value }) => ({ linkId, kind, seenValue: value })),
  );
}

// The same array for every task without signals, so that neither a row nor an effect takes it
// for new signals at each render.
const NO_SIGNALS: Signal[] = [];

export function findSignalsOfTask(inbox: Inbox | undefined, taskId: number): Signal[] {
  return inbox?.signaledTasks.find((task) => task.id === taskId)?.signals ?? NO_SIGNALS;
}

// The same array for every task without them, for the same reason.
const NO_SIGNALED_SUBTASKS: SignaledTask[] = [];

// An archived parent task stands for none of its subtasks, which are listed as any other task.
export function findUnlistedSignaledSubtasks(
  inbox: Inbox | undefined,
  task: TaskSummary,
  listedTaskIds: ReadonlySet<number>,
): SignaledTask[] {
  if (inbox === undefined || task.subtaskProgress === null || task.archivedAt !== null) {
    return NO_SIGNALED_SUBTASKS;
  }
  const signaledSubtasks = inbox.signaledTasks.filter(
    ({ id, parentTask }) => parentTask?.id === task.id && !listedTaskIds.has(id),
  );
  return signaledSubtasks.length === 0 ? NO_SIGNALED_SUBTASKS : signaledSubtasks;
}

function isSignalOfSameObservation(signal: Signal, otherSignal: Signal): boolean {
  return signal.linkId === otherSignal.linkId && signal.kind === otherSignal.kind;
}

function replaceSignalsOfSameObservations(signals: Signal[], newSignals: Signal[]): Signal[] {
  const signalsOfOtherObservations = signals.filter(
    (signal) => !newSignals.some((newSignal) => isSignalOfSameObservation(newSignal, signal)),
  );
  return [...signalsOfOtherObservations, ...newSignals];
}

// Selecting a task is reading its signals: they are marked as seen without a toast, and returned
// for as long as the task is selected, as the inbox stops listing them at once.
export function useSignalsMarkedSeen(taskId: number): Signal[] {
  const queryClient = useQueryClient();
  const signals = findSignalsOfTask(useInbox(), taskId);
  const [signalsSeenWhileSelected, setSignalsSeenWhileSelected] = useState<Signal[]>([]);
  const { mutate: markSeen } = useMutation({
    mutationFn: markSignalsSeen,
    onSuccess: () => invalidateDatabaseQueries(queryClient),
    onError: () => toast.error(m.inbox_mark_seen_failed()),
  });

  if (signals.some((signal) => !signalsSeenWhileSelected.includes(signal))) {
    setSignalsSeenWhileSelected(
      replaceSignalsOfSameObservations(signalsSeenWhileSelected, signals),
    );
  }

  useEffect(() => {
    if (signals.length > 0) {
      markSeen(signals);
    }
  }, [signals, markSeen]);

  return signalsSeenWhileSelected;
}
