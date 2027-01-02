import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { setWaitingFor, type TaskSummary, type WaitingFor } from "@/lib/api";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import { showUndoToast } from "@/lib/undo-toast";
import { m } from "@/paraglide/messages.js";

type WaitingForChange = {
  previousWaitingFor: WaitingFor | null;
  newWaitingFor: WaitingFor | null;
  undoToastMessage?: string;
};

export function useTaskWaitingForControls(task: Pick<TaskSummary, "id" | "waitingFor">) {
  const queryClient = useQueryClient();
  const setTaskWaitingFor = useMutation({
    // Each change of the awaited tasks saves the whole list, so the last list must be the last one written.
    scope: { id: `waiting-for-${task.id}` },
    mutationFn: ({ newWaitingFor }: WaitingForChange) => setWaitingFor(task.id, newWaitingFor),
    onSuccess: (_data, { previousWaitingFor, undoToastMessage }) => {
      if (undoToastMessage !== undefined) {
        showUndoToast(queryClient, {
          message: undoToastMessage,
          undo: () => setWaitingFor(task.id, previousWaitingFor),
        });
      }
      return invalidateDatabaseQueries(queryClient);
    },
    onError: () => toast.error(m.waiting_for_edit_failed()),
  });
  const waitingFor = setTaskWaitingFor.isPending
    ? setTaskWaitingFor.variables.newWaitingFor
    : task.waitingFor;

  function changeWaitingFor(newWaitingFor: WaitingFor | null, undoToastMessage?: string) {
    setTaskWaitingFor.mutate({ previousWaitingFor: waitingFor, newWaitingFor, undoToastMessage });
  }

  return { waitingFor, changeWaitingFor };
}
