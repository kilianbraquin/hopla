import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { EditableTitle } from "@/components/editable-title";
import { TaskActionsMenu } from "@/components/task/task-actions-menu";
import { type TaskDetails, updateTask } from "@/lib/api";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import { m } from "@/paraglide/messages.js";

export function TaskTitle({ task, onLinkAdd }: { task: TaskDetails; onLinkAdd: () => void }) {
  const queryClient = useQueryClient();
  const rename = useMutation({
    mutationFn: (newTitle: string) => updateTask(task.id, { title: newTitle }),
    onSuccess: () => invalidateDatabaseQueries(queryClient),
    onError: () => toast.error(m.title_edit_failed()),
  });
  return (
    <h1 className="min-w-0 flex-1 text-2xl font-semibold">
      <EditableTitle
        title={rename.isPending ? rename.variables : task.title}
        label={m.title_field()}
        menu={<TaskActionsMenu task={task} onLinkAdd={onLinkAdd} />}
        onSave={(newTitle) => rename.mutate(newTitle)}
      />
    </h1>
  );
}
