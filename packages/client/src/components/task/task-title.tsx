import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { EditableTitle } from "@/components/editable-title";
import { updateTask } from "@/lib/api";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import { m } from "@/paraglide/messages.js";

export function TaskTitle({ taskId, title }: { taskId: number; title: string }) {
  const queryClient = useQueryClient();
  const rename = useMutation({
    mutationFn: (newTitle: string) => updateTask(taskId, { title: newTitle }),
    onSuccess: () => invalidateDatabaseQueries(queryClient),
    onError: () => toast.error(m.title_edit_failed()),
  });
  return (
    <h1 className="-mx-2 -my-1 min-w-0 flex-1 text-2xl font-semibold">
      <EditableTitle
        title={rename.isPending ? rename.variables : title}
        label={m.title_field()}
        className="rounded-lg px-2 py-1 hover:bg-muted/50 focus-visible:ring-[3px] focus-visible:ring-ring/50"
        onSave={(newTitle) => rename.mutate(newTitle)}
      />
    </h1>
  );
}
