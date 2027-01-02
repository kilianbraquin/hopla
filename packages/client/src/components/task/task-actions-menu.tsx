import { IconLink, IconTrash } from "@tabler/icons-react";
import { useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { MoreActionsMenu } from "@/components/more-actions-menu";
import { TaskDeleteDialog } from "@/components/task/task-delete-dialog";
import { TaskDialogPopover } from "@/components/task/task-dialog-popover";
import { getChooseParentTaskLabel } from "@/components/task/task-parent-task-controls";
import { TaskParentTaskPicker } from "@/components/task/task-parent-task-picker";
import { TaskPickerPopoverContent } from "@/components/task/task-picker";
import { TaskSubtaskMenuItems } from "@/components/task/task-subtask-menu-items";
import { TaskSubtaskPicker } from "@/components/task/task-subtask-picker";
import { DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { PopoverAnchor } from "@/components/ui/popover";
import type { TaskDetails } from "@/lib/api";
import { useForegroundDialog } from "@/lib/foreground-dialog";
import {
  isSelectedAmongSiblings,
  withoutSelectedTask,
  withSelectedTask,
} from "@/lib/selected-task";
import { m } from "@/paraglide/messages.js";

export function TaskActionsMenu({ task, onLinkAdd }: { task: TaskDetails; onLinkAdd: () => void }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const deletion = useForegroundDialog();
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  // Outlives the opening of the picker, which still shows its content while it closes.
  const [pickerKind, setPickerKind] = useState<"subtask" | "parentTask">("subtask");
  const buttonRef = useRef<HTMLButtonElement>(null);
  const isLinkFieldAwaitingMenuClose = useRef(false);

  function openPicker(kind: "subtask" | "parentTask") {
    setPickerKind(kind);
    setIsPickerOpen(true);
  }

  function selectParentTaskOrCloseDialog() {
    setSearchParams(
      task.parentTask !== null && isSelectedAmongSiblings(searchParams)
        ? withSelectedTask(searchParams, task.parentTask.id)
        : withoutSelectedTask(searchParams),
      // The Back button of the browser would open the deleted task.
      { replace: true },
    );
  }

  return (
    <>
      <TaskDialogPopover open={isPickerOpen} onOpenChange={setIsPickerOpen}>
        <PopoverAnchor virtualRef={buttonRef} />
        <MoreActionsMenu
          buttonRef={buttonRef}
          onCloseAutoFocus={(event) => {
            // The field of the picker keeps the focus that the closing menu would give back.
            if (isPickerOpen) {
              event.preventDefault();
            }
            // The menu keeps the focus until it is closed: the field of the link would lose it at
            // once, which cancels the link.
            if (isLinkFieldAwaitingMenuClose.current) {
              isLinkFieldAwaitingMenuClose.current = false;
              event.preventDefault();
              onLinkAdd();
            }
          }}
        >
          <DropdownMenuItem
            onSelect={() => {
              isLinkFieldAwaitingMenuClose.current = true;
            }}
          >
            <IconLink aria-hidden />
            {m.link_add()}
          </DropdownMenuItem>
          <TaskSubtaskMenuItems
            task={task}
            isParentTaskShown
            MenuItem={DropdownMenuItem}
            onSubtaskAdd={() => openPicker("subtask")}
            onParentTaskChoose={() => openPicker("parentTask")}
          />
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => deletion.setIsOpen(true)}>
            <IconTrash aria-hidden />
            {m.action_delete()}
          </DropdownMenuItem>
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
      </TaskDialogPopover>
      <TaskDeleteDialog
        task={task}
        open={deletion.isOpen}
        onOpenChange={deletion.setIsOpen}
        onDeleted={selectParentTaskOrCloseDialog}
      />
    </>
  );
}
