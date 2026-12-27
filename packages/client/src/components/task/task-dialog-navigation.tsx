import { IconChevronDown, IconChevronUp } from "@tabler/icons-react";
import { type HotkeyChord, useHotkey } from "@tanstack/react-hotkeys";
import { useQuery } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";
import { Navigate, useSearchParams } from "react-router";
import { HotkeyKeys } from "@/components/hotkey-keys";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { TaskSummary } from "@/lib/api";
import {
  isSelectedAmongSiblings,
  withSelectedTask,
  withTaskSelectedAmongSiblings,
} from "@/lib/selected-task";
import { taskQueryOptions } from "@/lib/task-query";
import { m } from "@/paraglide/messages.js";

const PREVIOUS_TASK_HOTKEY: HotkeyChord = "ArrowUp";
const NEXT_TASK_HOTKEY: HotkeyChord = "ArrowDown";

function includesTask(taskIds: number[], taskId: string): boolean {
  return taskIds.some((candidateId) => String(candidateId) === taskId);
}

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

function isConfirmationOpen(): boolean {
  return document.querySelector('[role="alertdialog"]') !== null;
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
      // key that a select or a menu already took is not a hotkey. Selecting another task would close
      // the confirmation that is open over this one.
      enabled: () => taskId !== undefined && !isConfirmationOpen(),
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

// The tasks keep the order their rows had when the dialog opened, whatever leaves the rows or is
// sorted again since: handling a task then going to the next one follows that order. A task
// listed since comes after them, as the ones of the next page of the Archive page do.
function addNewlyListedTaskIds(taskIdsInOrder: number[], listedTaskIds: number[]): number[] {
  const taskIdsAlreadyInOrder = new Set(taskIdsInOrder);
  const newlyListedTaskIds = listedTaskIds.filter(
    (listedTaskId) => !taskIdsAlreadyInOrder.has(listedTaskId),
  );
  return newlyListedTaskIds.length === 0
    ? taskIdsInOrder
    : [...taskIdsInOrder, ...newlyListedTaskIds];
}

function useListedTaskIdsInFirstOrder(listedTaskIds: number[]): number[] {
  const [taskIdsInFirstOrder, setTaskIdsInFirstOrder] = useState(listedTaskIds);
  const taskIds = addNewlyListedTaskIds(taskIdsInFirstOrder, listedTaskIds);
  if (taskIds !== taskIdsInFirstOrder) {
    setTaskIdsInFirstOrder(taskIds);
  }
  return taskIds;
}

const NO_SIBLINGS: { parentTaskId: number | null; taskIds: number[] } = {
  parentTaskId: null,
  taskIds: [],
};

function keepActiveOrSelectedSubtasks(
  subtasks: TaskSummary[],
  selectedTaskId: string,
): TaskSummary[] {
  return subtasks.filter(
    (subtask) => subtask.archivedAt === null || String(subtask.id) === selectedTaskId,
  );
}

function useSiblingTaskIdsInFirstOrder(selectedTaskId: string): number[] {
  const [siblings, setSiblings] = useState(NO_SIBLINGS);
  const { data: selectedTask } = useQuery(taskQueryOptions(selectedTaskId));
  // Until the selected task is read, it is one of the siblings the navigation went through.
  const parentTaskId =
    selectedTask === undefined ? siblings.parentTaskId : (selectedTask.parentTask?.id ?? null);
  const { data: parentTask } = useQuery(
    taskQueryOptions(parentTaskId === null ? undefined : String(parentTaskId)),
  );
  const siblingsInOrder = siblings.parentTaskId === parentTaskId ? siblings.taskIds : [];
  const listedSiblings = keepActiveOrSelectedSubtasks(parentTask?.subtasks ?? [], selectedTaskId);
  const taskIds = addNewlyListedTaskIds(
    siblingsInOrder,
    listedSiblings.map((subtask) => subtask.id),
  );
  if (parentTaskId !== siblings.parentTaskId || taskIds !== siblings.taskIds) {
    setSiblings({ parentTaskId, taskIds });
  }
  return taskIds;
}

export function TaskDialogNavigation({
  selectedTaskId,
  listedTaskIds,
  onLastListedTaskReached,
}: {
  selectedTaskId: string;
  listedTaskIds: number[] | undefined;
  onLastListedTaskReached: (() => void) | undefined;
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const listedTaskIdsInOrder = useListedTaskIdsInFirstOrder(listedTaskIds ?? []);
  const siblingTaskIdsInOrder = useSiblingTaskIdsInFirstOrder(selectedTaskId);
  const isListed = includesTask(listedTaskIdsInOrder, selectedTaskId);
  const isSubtask = includesTask(siblingTaskIdsInOrder, selectedTaskId);
  const hasOtherSiblings = isSubtask && siblingTaskIdsInOrder.length > 1;
  // A subtask with a row of its own is handled as any other task of the list, which going through
  // its siblings would leave, unless it was selected among them. The siblings leave out the archived
  // ones: a subtask of an archived parent task would often have no task to go to.
  const goesThroughSiblings =
    hasOtherSiblings && (isSelectedAmongSiblings(searchParams) || !isListed);
  // Until the rows are loaded, nothing tells whether the selected task has one.
  const areRowsLoaded = listedTaskIdsInOrder.length > 0;
  const isSubtaskWithoutRow = isSubtask && areRowsLoaded && !isListed;
  const { previousTaskId, nextTaskId } = findNeighborTaskIds(
    goesThroughSiblings ? siblingTaskIdsInOrder : listedTaskIdsInOrder,
    selectedTaskId,
  );

  function selectTask(taskId: number) {
    const withNeighborTask = goesThroughSiblings ? withTaskSelectedAmongSiblings : withSelectedTask;
    setSearchParams(withNeighborTask(searchParams, taskId), { replace: true });
    if (taskId === listedTaskIds?.at(-1)) {
      onLastListedTaskReached?.();
    }
  }

  useTaskSelectionHotkey(PREVIOUS_TASK_HOTKEY, previousTaskId, selectTask);
  useTaskSelectionHotkey(NEXT_TASK_HOTKEY, nextTaskId, selectTask);

  if (listedTaskIds === undefined && siblingTaskIdsInOrder.length === 0) {
    return null;
  }
  return (
    <div className="flex shrink-0 items-center @md:-ml-3">
      {/* A subtask without a row can get one while it is selected, as when it leaves the backlog:
          the list would then give no way back to its siblings. */}
      {isSubtaskWithoutRow && !isSelectedAmongSiblings(searchParams) && (
        <Navigate
          to={{
            search: withTaskSelectedAmongSiblings(searchParams, Number(selectedTaskId)).toString(),
          }}
          replace
        />
      )}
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
