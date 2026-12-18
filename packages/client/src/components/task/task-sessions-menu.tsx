import { IconHistory } from "@tabler/icons-react";
import { ClaudeCodeSessionMenuItems } from "@/components/task/task-session-menu-items";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { TaskDetails } from "@/lib/api";
import { hasClaudeCodeSession } from "@/lib/claude-session";
import { m } from "@/paraglide/messages.js";

export function TaskSessionsMenu({ actors }: Pick<TaskDetails, "actors">) {
  const sessions = actors.filter(hasClaudeCodeSession);
  if (sessions.length === 0) {
    return null;
  }
  return (
    <DropdownMenu>
      <Tooltip>
        {/* The menu gives the focus back to the button when it closes, which would reopen the tooltip. */}
        <TooltipTrigger asChild onFocus={(event) => event.preventDefault()}>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="text-muted-foreground tabular-nums">
              <IconHistory aria-hidden />
              <span className="sr-only">{m.label_sessions()}</span>
              {sessions.length}
            </Button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent>{m.label_sessions()}</TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="end" className="w-96 max-w-[calc(100vw-1rem)]">
        <ClaudeCodeSessionMenuItems
          sessions={sessions}
          MenuItem={DropdownMenuItem}
          MenuLabel={DropdownMenuLabel}
          MenuSeparator={DropdownMenuSeparator}
        />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
