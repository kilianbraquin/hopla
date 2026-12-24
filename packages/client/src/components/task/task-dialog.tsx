import { IconX } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { type ReactNode, useRef } from "react";
import { useSearchParams } from "react-router";
import { TaskBody } from "@/components/task/task-content";
import { TaskReferenceCopyButton } from "@/components/task/task-reference-copy-button";
import { TaskSessionsMenu } from "@/components/task/task-sessions-menu";
import { TaskWorkingDirectoryActions } from "@/components/task/task-working-directory-actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { NotFoundError, type TaskDetails } from "@/lib/api";
import { findSelectedTaskId, withoutSelectedTask } from "@/lib/selected-task";
import { taskQueryOptions } from "@/lib/task-query";
import { m } from "@/paraglide/messages.js";

function isTextField(element: EventTarget | null): boolean {
  return element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement;
}

function isInToast(element: EventTarget | null): boolean {
  return element instanceof Element && element.closest("[data-sonner-toast]") !== null;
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
  if (error !== null) {
    return <p className="p-4 text-destructive @md:p-6">{m.task_load_failed()}</p>;
  }
  if (task === undefined) {
    return null;
  }
  return <TaskBody task={task} />;
}

function TaskDialog({
  taskId,
  navigation,
  onClose,
}: {
  taskId: string;
  navigation: ReactNode;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const elementFocusedBeforeOpeningRef = useRef<Element | null>(null);
  const { data: task, error } = useQuery(taskQueryOptions(taskId));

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
          elementFocusedBeforeOpeningRef.current = document.activeElement;
          // Focusing the first button of the dialog would open its tooltip.
          event.preventDefault();
          dialogRef.current?.focus();
        }}
        onCloseAutoFocus={() => {
          // A dialog without a trigger gives the focus back to nothing. The row of its task comes
          // first, as it is no longer the one that opened it once another task was selected.
          const elementToFocus = findRowLink(taskId) ?? elementFocusedBeforeOpeningRef.current;
          if (elementToFocus instanceof HTMLElement) {
            elementToFocus.focus();
          }
        }}
        onPointerDownOutside={(event) => {
          // The dialog closes after the click on a toast is handled, which would undo the selection
          // of the task that the toast opens.
          if (isInToast(event.target)) {
            event.preventDefault();
          }
        }}
        onEscapeKeyDown={(event) => {
          // Escape gives a field its saved value back before it closes the dialog.
          if (isTextField(event.target)) {
            event.preventDefault();
          }
        }}
      >
        <DialogTitle className="sr-only">{task?.title}</DialogTitle>
        {/* The header is as far from its edges as the body, and the ghost buttons at its ends reach
            into it by the space their icon stands inside them, which lines the drawings of these
            icons up with the title and with the right edge of the cards. */}
        <header className="flex shrink-0 items-center gap-2 border-b p-2 @md:px-6">
          {navigation !== null && <div className="@md:-ml-3">{navigation}</div>}
          {task !== undefined && <TaskReferenceCopyButton taskId={task.id} />}
          <div className="ml-auto flex shrink-0 items-center gap-2 @md:-mr-3">
            {task !== undefined && (
              <>
                <TaskSessionsMenu actors={task.actors} />
                <TaskWorkingDirectoryActions task={task} />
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

export function SelectedTaskDialog({
  renderNavigation,
}: {
  renderNavigation?: (selectedTaskId: string) => ReactNode;
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedTaskId = findSelectedTaskId(searchParams);
  if (selectedTaskId === null) {
    return null;
  }
  return (
    <TaskDialog
      taskId={selectedTaskId}
      navigation={renderNavigation?.(selectedTaskId) ?? null}
      onClose={() => setSearchParams(withoutSelectedTask)}
    />
  );
}
