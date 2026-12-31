import { useRef, useState } from "react";
import { MoreActionsMenu } from "@/components/more-actions-menu";
import { getChooseParentTaskLabel } from "@/components/task/task-parent-task-controls";
import { TaskParentTaskPicker } from "@/components/task/task-parent-task-picker";
import { TaskPickerPopover, TaskPickerPopoverContent } from "@/components/task/task-picker";
import { TaskSubtaskMenuItems } from "@/components/task/task-subtask-menu-items";
import { TaskSubtaskPicker } from "@/components/task/task-subtask-picker";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { PopoverAnchor } from "@/components/ui/popover";
import type { TaskDetails } from "@/lib/api";
import { m } from "@/paraglide/messages.js";

export function TaskActionsMenu({ task }: { task: TaskDetails }) {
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
      <PopoverAnchor virtualRef={buttonRef} />
      <MoreActionsMenu
        buttonRef={buttonRef}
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
      </MoreActionsMenu>
      <TaskPickerPopoverContent
        align="start"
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
