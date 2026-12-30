import { useHotkey } from "@tanstack/react-hotkeys";
import { cn } from "cn";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { IgnoreTaskSuggestionButton } from "@/components/inbox/inbox-ignore-task-suggestion-button";
import { InboxSection, PENDING_ROW_CLASS_NAME } from "@/components/inbox/inbox-section";
import { UnfoldedTaskSuggestion } from "@/components/inbox/inbox-unfolded-task-suggestion";
import { LinkServiceIcon } from "@/components/task/task-link-icon";
import { Button } from "@/components/ui/button";
import type { TaskSuggestion } from "@/lib/api";
import { isFocusLost } from "@/lib/dialog-focus";
import { type TaskSuggestionSection, useIgnoreTaskSuggestions } from "@/lib/inbox-task-suggestions";
import { recognizeLink } from "@/lib/links";
import { SYNCHRONIZED_INTEGRATIONS } from "@/lib/synchronized-integrations";
import { m } from "@/paraglide/messages.js";

function findUnfoldedUrl(
  previousUnfoldedUrl: string | undefined,
  previousUrls: string[],
  urls: string[],
): string | undefined {
  function isStillListed(url: string): boolean {
    return urls.includes(url);
  }

  const previousIndex = previousUrls.findIndex((url) => url === previousUnfoldedUrl);
  const sameOrNextListedUrl = previousUrls.slice(previousIndex).find(isStillListed);
  const precedingListedUrl = previousUrls.slice(0, previousIndex).findLast(isStillListed);
  return sameOrNextListedUrl ?? precedingListedUrl ?? urls[0];
}

function useUnfoldedUrl(urls: string[]) {
  const [previous, setPrevious] = useState({ unfoldedUrl: urls[0], urls });
  const unfoldedUrl = findUnfoldedUrl(previous.unfoldedUrl, previous.urls, urls);

  if (urls.join() !== previous.urls.join()) {
    setPrevious({ unfoldedUrl, urls });
  }

  return {
    unfoldedUrl,
    unfoldSuggestion: (url: string) => setPrevious({ unfoldedUrl: url, urls }),
  };
}

// The dialog opens with the focus still on what is behind it.
function isFocusBehindDialog(): boolean {
  return document.activeElement?.matches("#root *") === true;
}

function FoldedTaskSuggestion({
  suggestion,
  onUnfold,
}: {
  suggestion: TaskSuggestion;
  onUnfold: () => void;
}) {
  const ignore = useIgnoreTaskSuggestions();

  return (
    <div
      role="listitem"
      aria-busy={ignore.isPending}
      className={cn(
        "-mx-2 flex items-start rounded-md pr-1 text-sm transition-colors duration-100 hover:bg-muted/50",
        ignore.isPending && PENDING_ROW_CLASS_NAME,
      )}
    >
      <button
        type="button"
        aria-expanded={false}
        className="flex min-w-0 flex-1 items-baseline gap-3 rounded-md py-1.5 pl-2 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 pointer-coarse:py-2.5"
        onClick={onUnfold}
      >
        <span className="line-clamp-2 min-w-0 flex-1 leading-5 wrap-break-word @md:line-clamp-1">
          {suggestion.title}
        </span>
        <span className="hidden shrink-0 text-xs text-muted-foreground @md:block">
          {recognizeLink(suggestion.url)?.label}
        </span>
      </button>
      <span className="py-1 pl-2 pointer-coarse:py-2">
        <IgnoreTaskSuggestionButton onClick={() => ignore.mutate([suggestion.url])} />
      </span>
    </div>
  );
}

// As tall as a line of the title of its section, so that a section with one is as tall as a
// section without.
function IgnoreAllAction({ taskSuggestions }: { taskSuggestions: TaskSuggestion[] }) {
  const ignoreAll = useIgnoreTaskSuggestions();
  return (
    <Button
      variant="ghost"
      size="xs"
      className="-my-0.5 -mr-1 text-muted-foreground hover:text-foreground"
      onClick={() => ignoreAll.mutate(taskSuggestions.map((suggestion) => suggestion.url))}
    >
      {m.inbox_ignore_all()}
    </Button>
  );
}

export function TaskSuggestionSections({ sections }: { sections: TaskSuggestionSection[] }) {
  const urls = sections.flatMap((section) => section.taskSuggestions.map(({ url }) => url));
  const { unfoldedUrl, unfoldSuggestion } = useUnfoldedUrl(urls);
  const unfoldedRowRef = useRef<HTMLDivElement>(null);
  const unfoldedLinkRef = useRef<HTMLAnchorElement>(null);

  // The whole row comes in sight, as its projects are what it is unfolded for.
  function focusUnfoldedSuggestion() {
    unfoldedLinkRef.current?.focus({ preventScroll: true });
    unfoldedRowRef.current?.scrollIntoView({ block: "nearest" });
  }

  // A row that leaves or unfolds takes the focus with it, out of reach of the hotkey that ignores the
  // unfolded suggestion. A focus that is still somewhere stays there: the list can change by itself, as
  // once an agent created the task of a suggestion.
  const joinedUrls = urls.join();
  useEffect(() => {
    if (isFocusLost() || isFocusBehindDialog()) {
      focusUnfoldedSuggestion();
    }
  }, [joinedUrls, unfoldedUrl]);

  function unfoldNeighborSuggestion(step: 1 | -1) {
    const neighborUrl = urls[urls.findIndex((url) => url === unfoldedUrl) + step];
    if (neighborUrl !== undefined) {
      flushSync(() => unfoldSuggestion(neighborUrl));
      focusUnfoldedSuggestion();
    }
  }

  // The button of the menu of projects opens it with the down arrow.
  const arrowOptions = { ignoreDefaultPrevented: true };
  useHotkey("ArrowUp", () => unfoldNeighborSuggestion(-1), arrowOptions);
  useHotkey("ArrowDown", () => unfoldNeighborSuggestion(1), arrowOptions);

  return (
    <div className="flex flex-col gap-6">
      {sections.map((section) => (
        <InboxSection
          key={section.integrationId}
          icon={<LinkServiceIcon service={section.integrationId} />}
          title={SYNCHRONIZED_INTEGRATIONS[section.integrationId].taskSuggestionsTitle}
          action={
            section.taskSuggestions.length > 1 && (
              <IgnoreAllAction taskSuggestions={section.taskSuggestions} />
            )
          }
        >
          <div role="list">
            {section.taskSuggestions.map((suggestion) =>
              suggestion.url === unfoldedUrl ? (
                <UnfoldedTaskSuggestion
                  key={suggestion.url}
                  integrationId={section.integrationId}
                  suggestion={suggestion}
                  rowRef={unfoldedRowRef}
                  linkRef={unfoldedLinkRef}
                />
              ) : (
                <FoldedTaskSuggestion
                  key={suggestion.url}
                  suggestion={suggestion}
                  onUnfold={() => unfoldSuggestion(suggestion.url)}
                />
              ),
            )}
          </div>
        </InboxSection>
      ))}
    </div>
  );
}
