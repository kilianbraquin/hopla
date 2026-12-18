import { IconChevronDown, IconChevronUp } from "@tabler/icons-react";
import { type HotkeyChord, useHotkey } from "@tanstack/react-hotkeys";
import { type ReactNode, useState } from "react";
import { useSearchParams } from "react-router";
import { HotkeyKeys } from "@/components/hotkey-keys";
import { isItemBeingMoved } from "@/components/task/task-dialog";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { withSelectedTask } from "@/lib/selected-task";
import { m } from "@/paraglide/messages.js";

const PREVIOUS_TASK_HOTKEY: HotkeyChord = "ArrowUp";
const NEXT_TASK_HOTKEY: HotkeyChord = "ArrowDown";

function findNeighborTaskIds(
  taskIds: number[],
  selectedTaskId: string,
): { previousTaskId: number | undefined; nextTaskId: number | undefined } {
  const index = taskIds.findIndex((taskId) => String(taskId) === selectedTaskId);
  if (index === -1) {
    return { previousTaskId: undefined, nextTaskId: undefined };
  }
  return {
    previousTaskId: index === 0 ? undefined : taskIds[index - 1],
    nextTaskId: taskIds[index + 1],
  };
}

function useTaskSelectionHotkey(
  hotkey: HotkeyChord,
  taskId: number | undefined,
  onSelect: (taskId: number) => void,
) {
  useHotkey(
    hotkey,
    () => {
      if (taskId !== undefined) {
        onSelect(taskId);
      }
    },
    {
      // A key without a task to select stays the one of the browser, which scrolls the task, and a
      // key that a select, a menu or the move of a subtask already took is not a hotkey.
      enabled: () => taskId !== undefined && !isItemBeingMoved(),
      ignoreDefaultPrevented: true,
    },
  );
}

function TaskDialogNavigationButton({
  label,
  hotkey,
  taskId,
  onSelect,
  children,
}: {
  label: string;
  hotkey: HotkeyChord;
  taskId: number | undefined;
  onSelect: (taskId: number) => void;
  children: ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={label}
          // A disabled button would lose the focus once it selects the last task it leads to.
          aria-disabled={taskId === undefined}
          className="text-muted-foreground aria-disabled:pointer-events-none aria-disabled:opacity-50"
          onClick={taskId === undefined ? undefined : () => onSelect(taskId)}
        >
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent>
        {label}
        <HotkeyKeys hotkey={hotkey} />
      </TooltipContent>
    </Tooltip>
  );
}

export function TaskDialogNavigation({
  selectedTaskId,
  listedTaskIds,
  onLastListedTaskReached,
}: {
  selectedTaskId: string;
  listedTaskIds: number[] | undefined;
  onLastListedTaskReached?: () => void;
}) {
  const [, setSearchParams] = useSearchParams();
  // The tasks keep the order their rows had when the dialog opened, whatever leaves the rows or is
  // sorted again since: handling a task then going to the next one follows that order. A task
  // listed since comes after them, as the ones of the next page of the Archive page do.
  const [taskIdsInFirstListedOrder, setTaskIdsInFirstListedOrder] = useState(listedTaskIds ?? []);
  const taskIdsAlreadyInOrder = new Set(taskIdsInFirstListedOrder);
  const newlyListedTaskIds = (listedTaskIds ?? []).filter(
    (listedTaskId) => !taskIdsAlreadyInOrder.has(listedTaskId),
  );
  if (newlyListedTaskIds.length > 0) {
    setTaskIdsInFirstListedOrder([...taskIdsInFirstListedOrder, ...newlyListedTaskIds]);
  }
  const { previousTaskId, nextTaskId } = findNeighborTaskIds(
    taskIdsInFirstListedOrder,
    selectedTaskId,
  );

  function selectTask(taskId: number) {
    setSearchParams((searchParams) => withSelectedTask(searchParams, taskId), { replace: true });
    if (taskId === listedTaskIds?.at(-1)) {
      onLastListedTaskReached?.();
    }
  }

  useTaskSelectionHotkey(PREVIOUS_TASK_HOTKEY, previousTaskId, selectTask);
  useTaskSelectionHotkey(NEXT_TASK_HOTKEY, nextTaskId, selectTask);

  return (
    <div className="flex shrink-0 items-center">
      <TaskDialogNavigationButton
        label={m.task_dialog_previous_task()}
        hotkey={PREVIOUS_TASK_HOTKEY}
        taskId={previousTaskId}
        onSelect={selectTask}
      >
        <IconChevronUp aria-hidden />
      </TaskDialogNavigationButton>
      <TaskDialogNavigationButton
        label={m.task_dialog_next_task()}
        hotkey={NEXT_TASK_HOTKEY}
        taskId={nextTaskId}
        onSelect={selectTask}
      >
        <IconChevronDown aria-hidden />
      </TaskDialogNavigationButton>
    </div>
  );
}
