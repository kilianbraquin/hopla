import { type HotkeyChord, useHotkey } from "@tanstack/react-hotkeys";
import { cn } from "cn";
import { useRef } from "react";
import { CreateSuggestedTaskButton } from "@/components/inbox/inbox-create-suggested-task-button";
import { IgnoreTaskSuggestionButton } from "@/components/inbox/inbox-ignore-task-suggestion-button";
import { useReadLinksOfEnabledIntegrations } from "@/components/read-links";
import type { TaskSuggestion } from "@/lib/api";
import { useCreateSuggestedTask, useIgnoreTaskSuggestions } from "@/lib/inbox-task-suggestions";
import type { SynchronizedIntegrationId } from "@/lib/synchronized-integrations";

// A row whose change waits for the backend takes no other one.
const PENDING_ROW_CLASS_NAME = "pointer-events-none opacity-50";

const IGNORE_HOTKEY: HotkeyChord = "Mod+Backspace";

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
  const rowRef = useRef<HTMLDivElement>(null);
  const isPending = create.isPending || ignore.isPending;

  function createInProject(projectId?: number) {
    if (!isPending) {
      create.mutate(projectId);
    }
  }

  function ignoreSuggestion() {
    if (!isPending) {
      ignore.mutate([suggestion.url]);
    }
  }

  useHotkey(IGNORE_HOTKEY, ignoreSuggestion, { target: rowRef });

  return (
    <div
      ref={rowRef}
      role="listitem"
      aria-busy={isPending}
      className={cn(
        "-mx-2 flex items-start gap-3 rounded-md py-2 pr-1 pl-2 text-sm transition-colors duration-100 hover:bg-muted/50 has-focus-visible:bg-muted/50 has-data-[state=open]:bg-muted/50 pointer-coarse:py-2.5",
        isPending && PENDING_ROW_CLASS_NAME,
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
        <CreateSuggestedTaskButton onCreate={createInProject} />
        <IgnoreTaskSuggestionButton hotkey={IGNORE_HOTKEY} onClick={ignoreSuggestion} />
      </span>
    </div>
  );
}
