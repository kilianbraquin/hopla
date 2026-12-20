import { IconX } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { cn } from "cn";
import { type ReactNode, useRef } from "react";
import { useSearchParams } from "react-router";
import { TaskBody, TwoColumnTaskBody } from "@/components/task/task-content";
import { TaskReferenceCopyButton } from "@/components/task/task-reference-copy-button";
import { TaskSessionsMenu } from "@/components/task/task-sessions-menu";
import { TaskWorkingDirectoryActions } from "@/components/task/task-working-directory-actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { NotFoundError, type TaskDetails } from "@/lib/api";
import { useSignalsMarkedSeen } from "@/lib/inbox";
import { useMediaQuery } from "@/lib/media-query";
import { findSelectedTaskId, withoutSelectedTask } from "@/lib/selected-task";
import { taskQueryOptions } from "@/lib/task-query";
import { m } from "@/paraglide/messages.js";

// The `lg` breakpoint of Tailwind.
const TWO_COLUMN_MEDIA_QUERY = "(min-width: 64rem)";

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

function LoadedTaskDialogBody({
  task,
  hasTwoColumns,
}: {
  task: TaskDetails;
  hasTwoColumns: boolean;
}) {
  // Above the two bodies, so that the signals are kept when the screen crosses the width that
  // swaps them.
  const signals = useSignalsMarkedSeen(task.id);
  if (hasTwoColumns) {
    return <TwoColumnTaskBody key={task.id} task={task} signals={signals} />;
  }
  return (
    <div className="p-4 @md:p-6">
      <TaskBody key={task.id} task={task} signals={signals} />
    </div>
  );
}

function TaskDialogBody({
  task,
  error,
  hasTwoColumns,
}: {
  task: TaskDetails | undefined;
  error: Error | null;
  hasTwoColumns: boolean;
}) {
  if (error instanceof NotFoundError) {
    return <p className="p-4 text-muted-foreground @md:p-6">{m.task_not_found()}</p>;
  }
  if (error !== null) {
    return <p className="p-4 text-destructive @md:p-6">{m.task_load_failed()}</p>;
  }
  if (task === undefined) {
    return null;
  }
  return <LoadedTaskDialogBody task={task} hasTwoColumns={hasTwoColumns} />;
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
  const hasTwoColumns = useMediaQuery(TWO_COLUMN_MEDIA_QUERY);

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
        className={cn(
          // The duration shadcn gives a dialog would animate its height each time the window is
          // resized.
          "@container flex h-[calc(100svh-(--spacing(8)))] max-h-200 flex-col gap-0 overflow-hidden bg-background p-0 text-base text-foreground shadow-2xl ring-0 transition-none",
          hasTwoColumns ? "sm:max-w-250" : "sm:max-w-180",
        )}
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
        onEscapeKeyDown={(event) => {
          // Escape gives a field its saved value back before it closes the dialog.
          if (isTextField(event.target)) {
            event.preventDefault();
          }
        }}
      >
        <DialogTitle className="sr-only">{task?.title}</DialogTitle>
        {/* The navigation starts with a ghost button, whose icon stands inside it: the header is as
            far from its edge on both sides, which lines that icon up with the title. */}
        <header className="flex shrink-0 items-center gap-2 border-b p-2 @md:px-4">
          {navigation}
          {task !== undefined && <TaskReferenceCopyButton taskId={task.id} />}
          <div className="ml-auto flex shrink-0 items-center gap-2">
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
          <TaskDialogBody task={task} error={error} hasTwoColumns={hasTwoColumns} />
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function SelectedTaskDialog({
  renderNavigation,
}: {
  renderNavigation: (selectedTaskId: string) => ReactNode;
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedTaskId = findSelectedTaskId(searchParams);
  if (selectedTaskId === null) {
    return null;
  }
  return (
    <TaskDialog
      taskId={selectedTaskId}
      navigation={renderNavigation(selectedTaskId)}
      onClose={() => setSearchParams(withoutSelectedTask)}
    />
  );
}
