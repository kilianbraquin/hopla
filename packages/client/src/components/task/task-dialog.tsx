import { IconDots } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { cn } from "cn";
import { useSearchParams } from "react-router";
import { DialogCloseButton } from "@/components/dialog-close-button";
import { TaskBody } from "@/components/task/task-content";
import { TaskDialogNavigation } from "@/components/task/task-dialog-navigation";
import { TaskDialogParentTask } from "@/components/task/task-dialog-parent-task";
import { TaskDialogSubtaskMenu } from "@/components/task/task-dialog-subtask-menu";
import { TaskReferenceCopyButton } from "@/components/task/task-reference-copy-button";
import { TaskSessionsMenu } from "@/components/task/task-sessions-menu";
import { TaskWorkingDirectoryActions } from "@/components/task/task-working-directory-actions";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { NotFoundError, type TaskDetails } from "@/lib/api";
import { focusOpenedDialog, isDialogOpen, restoreFocus } from "@/lib/dialog-focus";
import { findSelectedTaskId, withoutSelectedTask } from "@/lib/selected-task";
import { taskQueryOptions } from "@/lib/task-query";
import { formatTaskReference, TASK_REFERENCE_PREFIX } from "@/lib/task-reference";
import { m } from "@/paraglide/messages.js";

function isTextField(element: EventTarget | null): boolean {
  return element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement;
}

// The row of a task is the link that selects it.
function findRowLink(taskId: string): HTMLAnchorElement | undefined {
  const rowLinks = document.querySelectorAll<HTMLAnchorElement>('[role="listitem"] a');
  return [...rowLinks].find(
    (rowLink) => findSelectedTaskId(new URL(rowLink.href).searchParams) === taskId,
  );
}

function TaskDialogBody({ task, error }: { task: TaskDetails | undefined; error: Error | null }) {
  if (error instanceof NotFoundError) {
    return <p className="p-4 text-muted-foreground @md:p-6">{m.task_not_found()}</p>;
  }
  if (task === undefined) {
    return error === null ? null : (
      <p className="p-4 text-destructive @md:p-6">{m.task_load_failed()}</p>
    );
  }
  return <TaskBody task={task} />;
}

// A page without a list gives none.
type ListedTasksProps = { listedTaskIds?: number[]; onLastListedTaskReached?: () => void };

function TaskDialog({
  taskId,
  listedTaskIds,
  onLastListedTaskReached,
  onClose,
}: {
  taskId: string;
  onClose: () => void;
} & ListedTasksProps) {
  const { data: task, error } = useQuery(taskQueryOptions(taskId));
  const parentTask = task?.parentTask ?? null;

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        // One height, whatever the task holds, so that the dialog does not move while its task loads
        // or grows. The duration shadcn gives a dialog would animate that height each time the window
        // is resized.
        className="@container flex h-[calc(100svh-(--spacing(8)))] max-h-200 flex-col gap-0 overflow-hidden bg-background p-0 text-base text-foreground shadow-2xl ring-0 transition-none sm:max-w-180 lg:max-w-250"
        onOpenAutoFocus={focusOpenedDialog}
        onCloseAutoFocus={() => {
          // The row of the task comes first, as it is no longer the one that opened the dialog once
          // another task was selected. The row of its parent task stands for a subtask without one.
          const rowLink =
            findRowLink(taskId) ??
            (parentTask === null ? undefined : findRowLink(String(parentTask.id)));
          // The dialog of the task suggestions comes back over the rows.
          if (rowLink === undefined || isDialogOpen()) {
            restoreFocus();
          } else {
            rowLink.focus();
          }
        }}
        onEscapeKeyDown={(event) => {
          // Escape gives a field its saved value back before it closes the dialog.
          if (isTextField(event.target)) {
            event.preventDefault();
          }
        }}
      >
        <DialogTitle className="sr-only">
          {task?.title ?? formatTaskReference(Number(taskId))}
        </DialogTitle>
        {/* The header is as far from its edges as the body, and the ghost buttons at its ends reach
            into it by the space their icon stands inside them, which lines the drawings of these
            icons up with the title and with the right edge of the cards. */}
        <header className="flex shrink-0 items-center gap-2 border-b p-2 @md:px-6">
          <TaskDialogNavigation
            selectedTaskId={taskId}
            listedTaskIds={listedTaskIds}
            onLastListedTaskReached={onLastListedTaskReached}
          />
          {task !== undefined && <TaskDialogParentTask task={task} />}
          {task !== undefined && (
            <TaskReferenceCopyButton
              taskId={task.id}
              className="-mr-1 -ml-1.5 inline-flex h-6 min-w-0 items-center rounded-md pr-1 pl-1.5 text-sm hover:bg-muted @2xl:shrink-0"
            >
              <span className="truncate font-medium">
                <span
                  className={cn(
                    "font-normal text-muted-foreground",
                    parentTask !== null && "hidden @2xl:inline",
                  )}
                >
                  {TASK_REFERENCE_PREFIX}
                </span>
                #{task.id}
              </span>
            </TaskReferenceCopyButton>
          )}
          <div className="ml-auto flex shrink-0 items-center gap-2 @md:-mr-3">
            {task !== undefined && (
              <>
                <TaskSessionsMenu actors={task.actors} />
                <TaskWorkingDirectoryActions task={task} />
                {parentTask === null && (
                  <TaskDialogSubtaskMenu
                    task={task}
                    label={m.task_more_actions()}
                    icon={<IconDots aria-hidden />}
                    size="icon-sm"
                    align="end"
                  />
                )}
              </>
            )}
            <DialogCloseButton />
          </div>
        </header>
        {/* A key per task shows each task from its top: the same element would keep how far the task
            before it was scrolled. */}
        <div key={taskId} className="min-h-0 flex-1 overflow-y-auto">
          <TaskDialogBody task={task} error={error} />
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function SelectedTaskDialog(listedTasksProps: ListedTasksProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedTaskId = findSelectedTaskId(searchParams);
  if (selectedTaskId === null) {
    return null;
  }
  return (
    <TaskDialog
      taskId={selectedTaskId}
      {...listedTasksProps}
      onClose={() => setSearchParams(withoutSelectedTask)}
    />
  );
}
