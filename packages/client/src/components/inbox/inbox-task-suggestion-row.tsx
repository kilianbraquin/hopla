import { cn } from "cn";
import { CreateSuggestedTaskButton } from "@/components/inbox/inbox-create-suggested-task-button";
import { IgnoreTaskSuggestionButton } from "@/components/inbox/inbox-ignore-task-suggestion-button";
import { useReadLinksOfEnabledIntegrations } from "@/components/read-links";
import type { TaskSuggestion } from "@/lib/api";
import { useCreateSuggestedTask, useIgnoreTaskSuggestions } from "@/lib/inbox-task-suggestions";
import type { SynchronizedIntegrationId } from "@/lib/synchronized-integrations";

export function TaskSuggestionRow({
  integrationId,
  suggestion,
}: {
  integrationId: SynchronizedIntegrationId;
  suggestion: TaskSuggestion;
}) {
  const create = useCreateSuggestedTask(integrationId, suggestion);
  const ignore = useIgnoreTaskSuggestions();
  const [readLink] = useReadLinksOfEnabledIntegrations([suggestion.url]);
  const isPending = create.isPending || ignore.isPending;

  return (
    <div
      role="listitem"
      // A row whose change waits for the backend takes no other one.
      inert={isPending}
      className={cn(
        "-mx-2 flex items-start gap-3 rounded-md py-2 pr-1 pl-2 text-sm transition-colors duration-100 hover:bg-muted/50 has-focus-visible:bg-muted/50 has-data-[state=open]:bg-muted/50 pointer-coarse:py-2.5",
        isPending && "opacity-50",
      )}
    >
      <a
        href={suggestion.url}
        target="_blank"
        rel="noreferrer"
        className="group/link flex min-w-0 flex-1 flex-col gap-0.5 rounded-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <span className="leading-5 wrap-break-word group-hover/link:underline">
          {suggestion.title}
        </span>
        {readLink?.renderTaskSuggestionDetails()}
      </a>
      <span className="flex shrink-0 items-center gap-1 pointer-coarse:gap-3">
        <CreateSuggestedTaskButton onCreate={create.mutate} />
        <IgnoreTaskSuggestionButton onClick={() => ignore.mutate([suggestion.url])} />
      </span>
    </div>
  );
}
