import {
  type Mutation,
  useMutation,
  useMutationState,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import {
  type AwaitedTask,
  fetchTask,
  setWaitingFor,
  type TaskSummary,
  type WaitingFor,
} from "@/lib/api";
import { getAwaitedTasks, toWaitingFor } from "@/lib/awaited-tasks";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import { showUndoToast } from "@/lib/undo-toast";
import { m } from "@/paraglide/messages.js";

type WaitingForChange = {
  previousWaitingFor: WaitingFor | null;
  newWaitingFor: WaitingFor | null;
  undoToastMessage?: string;
};

// Another removal, or an agent, can have changed the list since these tasks were removed: it is read again.
async function restoreAwaitedTasks(taskId: number, removedTasks: AwaitedTask[]): Promise<void> {
  const { waitingFor } = await fetchTask(String(taskId));
  await setWaitingFor(taskId, toWaitingFor([...getAwaitedTasks(waitingFor), ...removedTasks]));
}

export function useTaskWaitingForControls(task: Pick<TaskSummary, "id" | "waitingFor">) {
  const queryClient = useQueryClient();
  const mutationKey = ["task-waiting-for", task.id];
  const setTaskWaitingFor = useMutation({
    mutationKey,
    // Each change of the awaited tasks saves the whole list, so the last list must be the last one written.
    scope: { id: `waiting-for-${task.id}` },
    mutationFn: ({ newWaitingFor }: WaitingForChange) => setWaitingFor(task.id, newWaitingFor),
    onSuccess: (_data, { previousWaitingFor, newWaitingFor, undoToastMessage }) => {
      if (undoToastMessage !== undefined) {
        const keptTaskIds = getAwaitedTasks(newWaitingFor).map(({ id }) => id);
        const removedTasks = getAwaitedTasks(previousWaitingFor).filter(
          ({ id }) => !keptTaskIds.includes(id),
        );
        showUndoToast(queryClient, {
          message: undoToastMessage,
          undo: () => restoreAwaitedTasks(task.id, removedTasks),
        });
      }
      return invalidateDatabaseQueries(queryClient);
    },
    onError: () => toast.error(m.waiting_for_edit_failed()),
  });
  // The field and the card of a task both change its wait, and each starts from what the other is saving.
  const latestPendingChange = useMutationState({
    filters: { mutationKey, status: "pending" },
    select: (mutation: Mutation<void, Error, WaitingForChange>) => mutation.state.variables,
  }).at(-1);
  const waitingFor =
    latestPendingChange === undefined ? task.waitingFor : latestPendingChange.newWaitingFor;

  function changeWaitingFor(newWaitingFor: WaitingFor | null, undoToastMessage?: string) {
    setTaskWaitingFor.mutate({ previousWaitingFor: waitingFor, newWaitingFor, undoToastMessage });
  }

  return { waitingFor, changeWaitingFor };
}
