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
import { setParentTask, setTaskProject, type TaskSummary } from "@/lib/api";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import { restoreFocus } from "@/lib/dialog-focus";
import { m } from "@/paraglide/messages.js";

export type SubtaskProjectChange = {
  subtask: Pick<TaskSummary, "id" | "title">;
  parentTask: NonNullable<TaskSummary["parentTask"]>;
  projectId: number | null;
};

async function unassignParentTaskAndSetProject({
  subtask,
  projectId,
}: SubtaskProjectChange): Promise<void> {
  await setParentTask(subtask.id, null);
  await setTaskProject(subtask.id, projectId);
}

export function SubtaskProjectChangeDialog({
  projectChange,
  open,
  onOpenChange,
}: {
  projectChange: SubtaskProjectChange;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const changeProject = useMutation({
    mutationFn: unassignParentTaskAndSetProject,
    onError: () => toast.error(m.project_edit_failed()),
    // The parent task is already unassigned when only the change of the project fails.
    onSettled: () => invalidateDatabaseQueries(queryClient),
  });

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent onCloseAutoFocus={restoreFocus}>
        <AlertDialogHeader>
          <AlertDialogTitle>{m.subtask_project_edit_title()}</AlertDialogTitle>
          <AlertDialogDescription>
            {m.subtask_project_edit_description({
              title: projectChange.subtask.title,
              parentTask: projectChange.parentTask.title,
            })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{m.action_cancel()}</AlertDialogCancel>
          <AlertDialogAction onClick={() => changeProject.mutate(projectChange)}>
            {m.action_edit()}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
