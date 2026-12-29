import { IconChevronRight } from "@tabler/icons-react";
import { cn } from "cn";
import { useSearchParams } from "react-router";
import { InboxSynchronizationFailures } from "@/components/inbox/inbox-synchronization";
import { LinkServiceIcon } from "@/components/task/task-link-icon";
import type { TaskSuggestion } from "@/lib/api";
import { useInbox } from "@/lib/inbox";
import { withOpenTaskSuggestions } from "@/lib/inbox-task-suggestions";
import { useEnabledSynchronizedIntegrationIds } from "@/lib/synchronized-integrations";
import { m } from "@/paraglide/messages.js";

function OpenTaskSuggestionsButton({ taskSuggestions }: { taskSuggestions: TaskSuggestion[] }) {
  const [, setSearchParams] = useSearchParams();
  const suggestingIntegrationIds = useEnabledSynchronizedIntegrationIds().filter((id) =>
    taskSuggestions.some(({ integrationId }) => integrationId === id),
  );
  const hasUnseenSuggestion = taskSuggestions.some(({ seen }) => !seen);

  return (
    <button
      type="button"
      aria-haspopup="dialog"
      className={cn(
        "-mx-2 flex items-center gap-2 rounded-md px-2 py-2 text-left text-sm transition-colors duration-100 outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 pointer-coarse:min-h-11",
        hasUnseenSuggestion ? "bg-muted font-medium" : "text-muted-foreground",
      )}
      onClick={() => setSearchParams(withOpenTaskSuggestions)}
    >
      <span
        aria-hidden
        className={cn(
          "size-2 shrink-0 rounded-full",
          hasUnseenSuggestion ? "bg-primary" : "bg-muted-foreground/40",
        )}
      />
      <span className="min-w-0 flex-1 leading-5">
        {m.inbox_task_suggestion_count({ count: taskSuggestions.length })}
      </span>
      <span className="flex shrink-0 items-center gap-2 text-muted-foreground [&>svg]:size-3.5">
        {suggestingIntegrationIds.map((id) => (
          <LinkServiceIcon key={id} service={id} />
        ))}
        <IconChevronRight aria-hidden className="ml-1" />
      </span>
    </button>
  );
}

export function TaskSuggestionsBanner() {
  const inbox = useInbox();

  if (inbox === undefined) {
    return null;
  }
  return (
    <div className="mb-6 flex flex-col gap-2 empty:hidden">
      {inbox.taskSuggestions.length > 0 && (
        <OpenTaskSuggestionsButton taskSuggestions={inbox.taskSuggestions} />
      )}
      <InboxSynchronizationFailures synchronization={inbox.synchronization} />
    </div>
  );
}
