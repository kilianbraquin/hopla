import { IconInbox } from "@tabler/icons-react";
import { cn } from "cn";
import type { Ref } from "react";
import { useSearchParams } from "react-router";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useInbox } from "@/lib/inbox";
import { useTaskSuggestionSections, withOpenTaskSuggestions } from "@/lib/inbox-task-suggestions";
import { keepTooltipClosedOnFocus } from "@/lib/tooltip";
import { m } from "@/paraglide/messages.js";

export function TaskSuggestionsButton({ ref }: { ref: Ref<HTMLButtonElement> }) {
  const [, setSearchParams] = useSearchParams();
  const sections = useTaskSuggestionSections(useInbox()?.taskSuggestions);
  const taskSuggestions = sections.flatMap((section) => section.taskSuggestions);
  const hasUnseenSuggestion = taskSuggestions.some(({ seen }) => !seen);

  if (taskSuggestions.length === 0) {
    return null;
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild onFocus={keepTooltipClosedOnFocus}>
        <Button
          ref={ref}
          variant="outline"
          size="sm"
          className="gap-1.5 @xl:pr-1.5"
          onClick={() => setSearchParams(withOpenTaskSuggestions)}
        >
          <IconInbox aria-hidden />
          <span className="@max-xl:sr-only">{m.inbox_task_suggestions_short()}</span>
          <Badge
            variant={hasUnseenSuggestion ? "default" : "secondary"}
            className={cn(
              "min-w-5 px-1.5 tabular-nums @max-xl:sr-only",
              !hasUnseenSuggestion && "bg-foreground/15",
            )}
          >
            {taskSuggestions.length}
          </Badge>
        </Button>
      </TooltipTrigger>
      <TooltipContent>{m.inbox_task_suggestions()}</TooltipContent>
    </Tooltip>
  );
}
