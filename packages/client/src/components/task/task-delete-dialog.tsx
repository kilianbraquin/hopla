import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { deleteTask, type TaskSummary } from "@/lib/api";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import { restoreFocus } from "@/lib/dialog-focus";
import { m } from "@/paraglide/messages.js";

export function TaskDeleteDialog({
  task,
  open,
  onOpenChange,
}: {
  task: Pick<TaskSummary, "id" | "title" | "subtaskProgress">;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const deletion = useMutation({
    mutationFn: () => deleteTask(task.id),
    onSuccess: () => invalidateDatabaseQueries(queryClient),
    onError: () => toast.error(m.task_delete_failed()),
  });

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent onCloseAutoFocus={restoreFocus}>
        <AlertDialogHeader>
          <AlertDialogTitle>{m.task_delete_title()}</AlertDialogTitle>
          <AlertDialogDescription>
            {task.subtaskProgress === null
              ? m.task_delete_description({ title: task.title })
              : m.task_delete_description_with_subtasks({ title: task.title })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{m.action_cancel()}</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={() => deletion.mutate()}>
            {m.action_delete()}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
