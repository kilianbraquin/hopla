import { IconPlus } from "@tabler/icons-react";
import { HotkeyKeys } from "@/components/hotkey-keys";
import { NEW_TASK_HOTKEY } from "@/components/task/new-task-dialog";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { useSidebar } from "@/components/ui/sidebar";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { keepTooltipClosedOnFocus } from "@/lib/tooltip";
import { m } from "@/paraglide/messages.js";

export function NavNewTask({ onNewTaskOpen }: { onNewTaskOpen: () => void }) {
  const { setOpenMobile } = useSidebar();

  function openNewTask() {
    setOpenMobile(false);
    onNewTaskOpen();
  }

  return (
    <ButtonGroup className="rounded-md bg-input/30 ring-1 ring-border ring-inset">
      <Tooltip>
        <TooltipTrigger asChild onFocus={keepTooltipClosedOnFocus}>
          <Button
            variant="ghost"
            size="icon-sm"
            className="w-9"
            aria-label={m.task_create()}
            onClick={openNewTask}
          >
            <IconPlus aria-hidden />
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom">
          {m.task_create()}
          <HotkeyKeys hotkey={NEW_TASK_HOTKEY} />
        </TooltipContent>
      </Tooltip>
    </ButtonGroup>
  );
}
