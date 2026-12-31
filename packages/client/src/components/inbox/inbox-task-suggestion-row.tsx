import { type HotkeyChord, useHotkey } from "@tanstack/react-hotkeys";
import { cn } from "cn";
import { type FocusEvent, type KeyboardEvent, useRef } from "react";
import { CreateSuggestedTaskButton } from "@/components/inbox/inbox-create-suggested-task-button";
import { IgnoreTaskSuggestionButton } from "@/components/inbox/inbox-ignore-task-suggestion-button";
import { useReadLinksOfEnabledIntegrations } from "@/components/read-links";
import type { TaskSuggestion } from "@/lib/api";
import type { RowElementName, RowElementProps } from "@/lib/inbox-task-suggestion-focus";
import { useCreateSuggestedTask, useIgnoreTaskSuggestions } from "@/lib/inbox-task-suggestions";
import type { SynchronizedIntegrationId } from "@/lib/synchronized-integrations";

// A row whose change waits for the backend takes no other one.
const PENDING_ROW_CLASS_NAME = "pointer-events-none opacity-50";

const IGNORE_HOTKEY: HotkeyChord = "Mod+Backspace";

const ACTION_KEYS = ["Enter", " ", "Backspace"];

// The next row takes the focus once this one leaves: held down, the key would handle all of them.
// React gives a row the keys of its list of projects too, which is rendered outside of it.
function preventActionKeyRepeat(event: KeyboardEvent) {
  if (event.repeat && ACTION_KEYS.includes(event.key)) {
    event.preventDefault();
  }
}

export function TaskSuggestionRow({
  integrationId,
  suggestion,
  isCurrent,
  getElementProps,
}: {
  integrationId: SynchronizedIntegrationId;
  suggestion: TaskSuggestion;
  isCurrent: boolean;
  getElementProps: (elementName: RowElementName) => RowElementProps;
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

  // Pressing the mouse gives the focus too: scrolling then would move the button before the click.
  function scrollIntoViewOnKeyboardFocus(event: FocusEvent) {
    if (event.target.matches(":focus-visible")) {
      rowRef.current?.scrollIntoView({ block: "nearest" });
    }
  }

  useHotkey(IGNORE_HOTKEY, ignoreSuggestion, { target: rowRef, ignoreDefaultPrevented: true });

  return (
    <div
      ref={rowRef}
      role="listitem"
      aria-busy={isPending}
      onFocus={scrollIntoViewOnKeyboardFocus}
      onKeyDownCapture={preventActionKeyRepeat}
      className={cn(
        // The margins bring the title of a section in sight with its first row, and the row above a
        // toast.
        "scroll-mt-14 scroll-mb-24",
        "-mx-2 flex items-start gap-3 rounded-md py-2 pr-1 pl-2 text-sm transition-colors duration-100 hover:bg-muted/50 has-focus-visible:bg-muted/50 has-data-[state=open]:bg-muted/50 pointer-coarse:py-2.5",
        isPending && PENDING_ROW_CLASS_NAME,
      )}
    >
      <a
        {...getElementProps("link")}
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
        <CreateSuggestedTaskButton {...getElementProps("create")} onCreate={createInProject} />
        <IgnoreTaskSuggestionButton
          {...getElementProps("ignore")}
          // The keys ignore the row that has the focus, not the one under the mouse.
          hotkey={isCurrent ? IGNORE_HOTKEY : undefined}
          onClick={ignoreSuggestion}
        />
      </span>
    </div>
  );
}
