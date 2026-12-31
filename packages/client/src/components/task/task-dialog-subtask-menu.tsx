import { type ReactNode, useEffect, useRef, useState } from "react";
import { getChooseParentTaskLabel } from "@/components/task/task-parent-task-controls";
import { TaskParentTaskPicker } from "@/components/task/task-parent-task-picker";
import { TaskPickerPopover, TaskPickerPopoverContent } from "@/components/task/task-picker";
import { TaskSubtaskMenuItems } from "@/components/task/task-subtask-menu-items";
import { TaskSubtaskPicker } from "@/components/task/task-subtask-picker";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PopoverAnchor } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { TaskDetails } from "@/lib/api";
import { isFocusLostOrBehindDialog, restoreFocus } from "@/lib/dialog-focus";
import { canHaveParentTask } from "@/lib/parent-tasks";
import { keepTooltipClosedOnFocus } from "@/lib/tooltip";
import { m } from "@/paraglide/messages.js";

export function TaskDialogSubtaskMenu({
  task,
  label,
  icon,
  size,
  align,
}: {
  task: TaskDetails;
  label: string;
  icon: ReactNode;
  size: "icon-xs" | "icon-sm";
  align: "start" | "end";
}) {
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  // Outlives the opening of the picker, which still shows its content while it closes.
  const [pickerKind, setPickerKind] = useState<"subtask" | "parentTask">("subtask");
  const buttonRef = useRef<HTMLButtonElement>(null);
  // A parent task has the button of its subtasks instead. The picker that added the first subtask
  // stays open for the next ones.
  const canHaveParentTaskOrIsPickerOpen = canHaveParentTask(task) || isPickerOpen;

  function openPicker(kind: "subtask" | "parentTask") {
    setPickerKind(kind);
    setIsPickerOpen(true);
  }

  // The button takes the focus with it when it leaves, as it does on the change it was opened for.
  useEffect(
    () => () => {
      if (isFocusLostOrBehindDialog()) {
        restoreFocus();
      }
    },
    [canHaveParentTaskOrIsPickerOpen],
  );

  if (!canHaveParentTaskOrIsPickerOpen) {
    return null;
  }

  return (
    <TaskPickerPopover open={isPickerOpen} onOpenChange={setIsPickerOpen}>
      <DropdownMenu>
        <Tooltip>
          <PopoverAnchor asChild>
            <TooltipTrigger asChild onFocus={keepTooltipClosedOnFocus}>
              <DropdownMenuTrigger asChild>
                <Button
                  ref={buttonRef}
                  variant="ghost"
                  size={size}
                  aria-label={label}
                  className="text-muted-foreground"
                >
                  {icon}
                </Button>
              </DropdownMenuTrigger>
            </TooltipTrigger>
          </PopoverAnchor>
          <TooltipContent>{label}</TooltipContent>
        </Tooltip>
        <DropdownMenuContent
          align={align}
          className="w-auto"
          onCloseAutoFocus={(event) => {
            // The field of the picker keeps the focus that the closing menu would give back.
            if (isPickerOpen) {
              event.preventDefault();
            }
          }}
        >
          <TaskSubtaskMenuItems
            task={task}
            MenuItem={DropdownMenuItem}
            onSubtaskAdd={() => openPicker("subtask")}
            onParentTaskChoose={() => openPicker("parentTask")}
          />
        </DropdownMenuContent>
      </DropdownMenu>
      <TaskPickerPopoverContent
        align={align}
        aria-label={pickerKind === "subtask" ? m.subtask_add() : getChooseParentTaskLabel(task)}
        onCloseAutoFocus={() => buttonRef.current?.focus()}
      >
        {pickerKind === "subtask" ? (
          <TaskSubtaskPicker task={task} />
        ) : (
          <TaskParentTaskPicker task={task} onPicked={() => setIsPickerOpen(false)} />
        )}
      </TaskPickerPopoverContent>
    </TaskPickerPopover>
  );
}
