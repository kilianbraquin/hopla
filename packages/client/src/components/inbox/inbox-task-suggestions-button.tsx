import { IconInbox } from "@tabler/icons-react";
import { cn } from "cn";
import { useSearchParams } from "react-router";
import { Button } from "@/components/ui/button";
import { useInbox } from "@/lib/inbox";
import { useTaskSuggestionSections, withOpenTaskSuggestions } from "@/lib/inbox-task-suggestions";
import { m } from "@/paraglide/messages.js";

export function TaskSuggestionsButton() {
  const [, setSearchParams] = useSearchParams();
  const sections = useTaskSuggestionSections(useInbox()?.taskSuggestions);
  const taskSuggestions = sections.flatMap((section) => section.taskSuggestions);
  const hasUnseenSuggestion = taskSuggestions.some(({ seen }) => !seen);

  if (taskSuggestions.length === 0) {
    return null;
  }

  return (
    <Button
      variant="outline"
      size="sm"
      aria-haspopup="dialog"
      className="gap-1.5 border-input @xl:pr-1.5"
      onClick={() => setSearchParams(withOpenTaskSuggestions)}
    >
      <IconInbox aria-hidden />
      <span className="@max-xl:sr-only">{m.inbox_suggestions()}</span>
      <span
        className={cn(
          "h-5 min-w-5 rounded-full px-1.5 text-center text-xs leading-5 tabular-nums @max-xl:sr-only",
          hasUnseenSuggestion
            ? "bg-primary text-primary-foreground"
            : "bg-foreground/15 text-foreground",
        )}
      >
        {taskSuggestions.length}
      </span>
    </Button>
  );
}
