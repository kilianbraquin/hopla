import { type HotkeyChord, useHotkey } from "@tanstack/react-hotkeys";
import { useNavigate } from "react-router";
import { SingleFieldDialog } from "@/components/single-field-dialog";
import { createTask } from "@/lib/api";
import { selectedTaskPath } from "@/lib/selected-task";
import { m } from "@/paraglide/messages.js";

export const NEW_TASK_HOTKEY: HotkeyChord = "Q";

function isTaskTitle(title: string): boolean {
  return title !== "";
}

function isAnotherDialogOpen(): boolean {
  return document.querySelector('[role="dialog"]') !== null;
}

export function NewTaskDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const navigate = useNavigate();

  useHotkey(NEW_TASK_HOTKEY, () => {
    if (!isAnotherDialogOpen()) {
      onOpenChange(true);
    }
  });

  async function createTaskAndSelectIt(title: string) {
    const createdTaskId = await createTask({ title, status: "TODO" });
    await navigate(selectedTaskPath(createdTaskId, null));
  }

  return (
    <SingleFieldDialog
      open={open}
      onOpenChange={onOpenChange}
      heading={m.task_create()}
      fieldLabel={m.title_field()}
      placeholder={m.title_field()}
      submitLabel={m.action_create()}
      isValid={isTaskTitle}
      save={createTaskAndSelectIt}
      describeFailure={() => m.task_create_failed()}
    />
  );
}
