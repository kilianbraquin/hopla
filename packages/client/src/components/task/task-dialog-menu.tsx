import { IconDots, IconPlus } from "@tabler/icons-react";
import { useRef, useState } from "react";
import { TaskParentTaskMenuItems } from "@/components/task/task-parent-task-controls";
import { TaskParentTaskPicker } from "@/components/task/task-parent-task-picker";
import { TaskPickerPopover, TaskPickerPopoverContent } from "@/components/task/task-picker";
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
import { canHaveSubtasks } from "@/lib/parent-tasks";
import { keepTooltipClosedOnFocus } from "@/lib/tooltip";
import { m } from "@/paraglide/messages.js";

export function TaskDialogMenu({ task }: { task: TaskDetails }) {
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  // Outlives the opening of the picker, which still shows its content while it closes.
  const [pickerKind, setPickerKind] = useState<"subtask" | "parentTask">("subtask");
  const buttonRef = useRef<HTMLButtonElement>(null);

  function openPicker(kind: "subtask" | "parentTask") {
    setPickerKind(kind);
    setIsPickerOpen(true);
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
                  size="icon-sm"
                  aria-label={m.task_more_actions()}
                  className="text-muted-foreground"
                >
                  <IconDots aria-hidden />
                </Button>
              </DropdownMenuTrigger>
            </TooltipTrigger>
          </PopoverAnchor>
          <TooltipContent>{m.task_more_actions()}</TooltipContent>
        </Tooltip>
        <DropdownMenuContent
          align="end"
          className="w-auto"
          onCloseAutoFocus={(event) => {
            // The field of the picker keeps the focus that the closing menu would give back.
            if (isPickerOpen) {
              event.preventDefault();
            }
          }}
        >
          {canHaveSubtasks(task) && (
            <DropdownMenuItem onSelect={() => openPicker("subtask")}>
              <IconPlus aria-hidden />
              {m.subtask_add()}
            </DropdownMenuItem>
          )}
          <TaskParentTaskMenuItems
            task={task}
            MenuItem={DropdownMenuItem}
            onChoose={() => openPicker("parentTask")}
          />
        </DropdownMenuContent>
      </DropdownMenu>
      <TaskPickerPopoverContent
        align="end"
        aria-label={pickerKind === "subtask" ? m.subtask_add() : m.parent_task_edit()}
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
