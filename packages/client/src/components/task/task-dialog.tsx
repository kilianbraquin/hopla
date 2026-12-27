import { IconX } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useRef } from "react";
import { useSearchParams } from "react-router";
import { TaskBody } from "@/components/task/task-content";
import { TaskDialogMenu } from "@/components/task/task-dialog-menu";
import { TaskDialogNavigation } from "@/components/task/task-dialog-navigation";
import { TaskDialogParentTask } from "@/components/task/task-dialog-parent-task";
import { TaskReferenceCopyButton } from "@/components/task/task-reference-copy-button";
import { TaskSessionsMenu } from "@/components/task/task-sessions-menu";
import { TaskWorkingDirectoryActions } from "@/components/task/task-working-directory-actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { NotFoundError, type TaskDetails } from "@/lib/api";
import { restoreFocus } from "@/lib/dialog-focus";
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

function TaskDialogCloseButton() {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <DialogClose asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={m.task_dialog_close()}
            className="text-muted-foreground"
          >
            <IconX aria-hidden />
          </Button>
        </DialogClose>
      </TooltipTrigger>
      <TooltipContent>{m.task_dialog_close()}</TooltipContent>
    </Tooltip>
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

// The tasks of the page the dialog is over, in the order of its rows, or nothing for a page without
// a list.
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
  const dialogRef = useRef<HTMLDivElement>(null);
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
        ref={dialogRef}
        showCloseButton={false}
        aria-describedby={undefined}
        // One height, whatever the task holds, so that the dialog does not move while its task loads
        // or grows. The duration shadcn gives a dialog would animate that height each time the window
        // is resized.
        className="@container flex h-[calc(100svh-(--spacing(8)))] max-h-200 flex-col gap-0 overflow-hidden bg-background p-0 text-base text-foreground shadow-2xl ring-0 transition-none sm:max-w-180 lg:max-w-250"
        onOpenAutoFocus={(event) => {
          // Focusing the first button of the dialog would open its tooltip.
          event.preventDefault();
          dialogRef.current?.focus();
        }}
        onCloseAutoFocus={() => {
          // The row of the task comes first, as it is no longer the one that opened the dialog once
          // another task was selected. The row of its parent task stands for a subtask without one.
          const rowLink =
            findRowLink(taskId) ??
            (parentTask === null ? undefined : findRowLink(String(parentTask.id)));
          if (rowLink === undefined) {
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
          {parentTask !== null && <TaskDialogParentTask parentTask={parentTask} />}
          {task !== undefined && (
            <TaskReferenceCopyButton
              taskId={task.id}
              className="-mr-1 -ml-1.5 inline-flex h-6 min-w-0 items-center rounded-md pr-1 pl-1.5 text-sm hover:bg-muted @2xl:shrink-0"
            >
              <span className="truncate font-medium">
                <span className="font-normal text-muted-foreground">{TASK_REFERENCE_PREFIX}</span>#
                {task.id}
              </span>
            </TaskReferenceCopyButton>
          )}
          <div className="ml-auto flex shrink-0 items-center gap-2 @md:-mr-3">
            {task !== undefined && (
              <>
                <TaskSessionsMenu actors={task.actors} />
                <TaskWorkingDirectoryActions task={task} />
                <TaskDialogMenu task={task} />
              </>
            )}
            <TaskDialogCloseButton />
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
