import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { setTaskTagAssigned, type TaskSummary } from "@/lib/api";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import { useTags } from "@/lib/tags";
import { m } from "@/paraglide/messages.js";

type TagToggle = { tagId: number; assigned: boolean };

export function useTaskTagControls(task: Pick<TaskSummary, "id" | "tags">) {
  const queryClient = useQueryClient();
  const tags = useTags();
  const setTagAssigned = useMutation({
    mutationFn: ({ tagId, assigned }: TagToggle) => setTaskTagAssigned(task.id, tagId, assigned),
    onSuccess: () => invalidateDatabaseQueries(queryClient),
    onError: () => toast.error(m.tags_edit_failed()),
  });
  const pendingToggle = setTagAssigned.isPending ? setTagAssigned.variables : null;

  function isTagAssigned(tagId: number): boolean {
    return pendingToggle?.tagId === tagId
      ? pendingToggle.assigned
      : task.tags.some((tag) => tag.id === tagId);
  }

  function toggleTag(tagId: number) {
    setTagAssigned.mutate({ tagId, assigned: !isTagAssigned(tagId) });
  }

  return { tags, isTagAssigned, toggleTag };
}
