import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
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
import { deleteProject, fetchTasks, type Project, type TaskFilters } from "@/lib/api";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import { restoreFocus } from "@/lib/dialog-focus";
import { TASKS_PAGE } from "@/lib/tasks-page";
import { m } from "@/paraglide/messages.js";

function describeDeletion(project: Project, taskCount: number): string {
  return taskCount === 0
    ? m.project_delete_description({ name: project.name })
    : m.project_delete_description_with_tasks({ name: project.name, count: taskCount });
}

function ProjectDeleteConfirmation({ project }: { project: Project }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { projectId: shownProjectId } = useParams();
  const { setOpenMobile } = useSidebar();
  const deletion = useMutation({
    mutationFn: () => deleteProject(project.id),
    onSuccess: async () => {
      if (shownProjectId === String(project.id)) {
        setOpenMobile(false);
        await navigate(`/${TASKS_PAGE.section}`);
      }
      await invalidateDatabaseQueries(queryClient);
    },
    onError: () => toast.error(m.project_delete_failed()),
  });
  const projectTaskFilters: TaskFilters = { projectId: project.id };
  const { data: projectTasks, isLoadingError } = useQuery({
    queryKey: ["tasks", projectTaskFilters],
    queryFn: () => fetchTasks(projectTaskFilters),
    // Once the project is deleted, listing its tasks again could only fail.
    enabled: deletion.isIdle,
  });

  return (
    <>
      <AlertDialogHeader>
        <AlertDialogTitle>{m.project_delete_title()}</AlertDialogTitle>
        {isLoadingError ? (
          <AlertDialogDescription className="text-destructive">
            {m.project_load_failed()}
          </AlertDialogDescription>
        ) : (
          <AlertDialogDescription>
            {projectTasks !== undefined && describeDeletion(project, projectTasks.length)}
          </AlertDialogDescription>
        )}
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel>{m.action_cancel()}</AlertDialogCancel>
        <AlertDialogAction
          variant="destructive"
          disabled={projectTasks === undefined}
          onClick={() => deletion.mutate()}
        >
          {m.action_delete()}
        </AlertDialogAction>
      </AlertDialogFooter>
    </>
  );
}

export function ProjectDeleteDialog({
  project,
  open,
  onOpenChange,
}: {
  project: Project;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent onCloseAutoFocus={restoreFocus}>
        <ProjectDeleteConfirmation project={project} />
      </AlertDialogContent>
    </AlertDialog>
  );
}
