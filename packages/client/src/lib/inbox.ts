import {
  type QueryClient,
  queryOptions,
  skipToken,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { fetchInbox, type Inbox, type SignaledTask, updateSeenLinkObservations } from "@/lib/api";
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
  return useQuery(inboxQueryOptions(useIsInboxAvailable())).data;
}

export function useSignaledTask(taskId: number): SignaledTask | undefined {
  return useInbox()?.signaledTasks.find((task) => task.id === taskId);
}

// The toast that undoes outlives the signals it comes from, which leave the inbox and the dialog
// of their task: undoing is not the mutation of a component.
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
    mutationFn: (tasks: SignaledTask[]) =>
      updateSeenLinkObservations(
        tasks.flatMap((task) =>
          task.signals.map(({ linkId, kind, value }) => ({ linkId, kind, seenValue: value })),
        ),
      ),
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
