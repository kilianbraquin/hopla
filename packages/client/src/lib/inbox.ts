import {
  type QueryClient,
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
  updateSeenLinkObservations,
} from "@/lib/api";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import { useIsIntegrationEnabled } from "@/lib/settings";
import { m } from "@/paraglide/messages.js";

// The inbox holds what Jira and GitHub tell: it has nothing to show without one of them.
export function useIsInboxAvailable(): boolean {
  const isJiraEnabled = useIsIntegrationEnabled("jira");
  const isGithubEnabled = useIsIntegrationEnabled("github");
  return isJiraEnabled || isGithubEnabled;
}

export function inboxQueryOptions(isInboxAvailable: boolean) {
  return queryOptions({
    queryKey: ["inbox"],
    queryFn: isInboxAvailable ? fetchInbox : skipToken,
  });
}

export function useInbox(): Inbox | undefined {
  const isInboxAvailable = useIsInboxAvailable();
  const { data: inbox } = useQuery(inboxQueryOptions(isInboxAvailable));
  // The query keeps what it read before Jira and GitHub were disabled.
  return isInboxAvailable ? inbox : undefined;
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

// The toast that undoes outlives the signals it comes from, which leave the inbox: undoing is not
// the mutation of a component.
function showTasksAgain(queryClient: QueryClient, tasks: SignaledTask[]): void {
  const seenValuesBefore = tasks.flatMap((task) =>
    task.signals.map(({ linkId, kind, seenValue }) => ({ linkId, kind, seenValue })),
  );
  updateSeenLinkObservations(seenValuesBefore).then(
    () => invalidateDatabaseQueries(queryClient),
    () => toast.error(m.inbox_undo_failed()),
  );
}

// Each caller has its own mutation, so that tasks marked as seen one right after the other do not
// wait for each other.
export function useMarkTasksSeen() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (tasks: SignaledTask[]) => markSignalsSeen(tasks.flatMap((task) => task.signals)),
    onSuccess: (_nothing, tasks) => {
      toast(
        tasks.length === 1 ? m.inbox_task_seen() : m.inbox_tasks_seen({ count: tasks.length }),
        { action: { label: m.inbox_undo(), onClick: () => showTasksAgain(queryClient, tasks) } },
      );
      return invalidateDatabaseQueries(queryClient);
    },
    onError: () => toast.error(m.inbox_mark_seen_failed()),
  });
}
