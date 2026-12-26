import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router";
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
import { useSidebar } from "@/components/ui/sidebar";
import { deleteTag, type Tag } from "@/lib/api";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import { restoreFocus } from "@/lib/dialog-focus";
import { TASKS_PAGE } from "@/lib/tasks-page";
import { m } from "@/paraglide/messages.js";

export function TagDeleteDialog({
  tag,
  open,
  onOpenChange,
}: {
  tag: Tag;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { tagId: shownTagId } = useParams();
  const { setOpenMobile } = useSidebar();
  const deletion = useMutation({
    mutationFn: () => deleteTag(tag.id),
    onSuccess: async () => {
      if (shownTagId === String(tag.id)) {
        setOpenMobile(false);
        await navigate(`/${TASKS_PAGE.section}`);
      }
      await invalidateDatabaseQueries(queryClient);
    },
    onError: () => toast.error(m.tag_delete_failed()),
  });

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent onCloseAutoFocus={restoreFocus}>
        <AlertDialogHeader>
          <AlertDialogTitle>{m.tag_delete_title()}</AlertDialogTitle>
          <AlertDialogDescription>
            {m.tag_delete_description({ name: tag.name })}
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
