import { useHotkey } from "@tanstack/react-hotkeys";
import { cn } from "cn";
import { useEffect, useRef, useState } from "react";
import { IgnoreTaskSuggestionButton } from "@/components/inbox/inbox-ignore-task-suggestion-button";
import {
  PENDING_ROW_CLASS_NAME,
  UnfoldedTaskSuggestion,
} from "@/components/inbox/inbox-unfolded-task-suggestion";
import { SectionHeader } from "@/components/section-header";
import { LinkServiceIcon } from "@/components/task/task-link-icon";
import { Button } from "@/components/ui/button";
import type { TaskSuggestion } from "@/lib/api";
import { isNothingFocused } from "@/lib/dialog-focus";
import { useIsAnyDialogOpen } from "@/lib/foreground-dialog";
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
      variant="outline"
      size="xs"
      className="text-muted-foreground"
      onClick={() => ignoreAll.mutate(taskSuggestions.map((suggestion) => suggestion.url))}
    >
      {m.inbox_ignore_all()}
    </Button>
  );
}

function TaskSuggestionSectionHeader({
  section: { integrationId, taskSuggestions },
}: {
  section: TaskSuggestionSection;
}) {
  return (
    <SectionHeader
      action={taskSuggestions.length > 1 && <IgnoreAllAction taskSuggestions={taskSuggestions} />}
    >
      {/* A logo fills its box, so it looks bigger than the icon of a project of the same size, and lower
          than the title, whose capital letters are centered half a pixel above the middle of the line. */}
      <span className="shrink-0 -translate-y-[0.5px] scale-90">
        <LinkServiceIcon service={integrationId} />
      </span>
      {SYNCHRONIZED_INTEGRATIONS[integrationId].taskSuggestionsTitle}
    </SectionHeader>
  );
}

export function TaskSuggestionSections({ sections }: { sections: TaskSuggestionSection[] }) {
  const urls = sections.flatMap((section) => section.taskSuggestions.map(({ url }) => url));
  const { unfoldedUrl, unfoldSuggestion } = useUnfoldedUrl(urls);
  const unfoldedLinkRef = useRef<HTMLAnchorElement>(null);

  // A row that leaves or unfolds takes the focus with it, out of reach of the hotkey that ignores the
  // unfolded suggestion. The count of the rows does not tell that one left, as another can come at the
  // same time.
  const joinedUrls = urls.join();
  useEffect(() => {
    if (isNothingFocused()) {
      unfoldedLinkRef.current?.focus({ preventScroll: true });
    }
  }, [joinedUrls, unfoldedUrl]);

  function unfoldNeighborSuggestion(step: 1 | -1) {
    const neighborUrl = urls[urls.findIndex((url) => url === unfoldedUrl) + step];
    if (neighborUrl !== undefined) {
      // The focus would stay on another row or on a button: on the row that folds, it is lost with it,
      // and the effect gives it to the one that unfolds.
      unfoldedLinkRef.current?.focus({ preventScroll: true });
      unfoldSuggestion(neighborUrl);
    }
  }

  const isAnyDialogOpen = useIsAnyDialogOpen();
  // The button of the menu of projects opens it with the down arrow.
  const arrowOptions = { enabled: !isAnyDialogOpen, ignoreDefaultPrevented: true };
  useHotkey("ArrowUp", () => unfoldNeighborSuggestion(-1), arrowOptions);
  useHotkey("ArrowDown", () => unfoldNeighborSuggestion(1), arrowOptions);

  return (
    // The space below lets the last row scroll above a toast.
    <div className="flex flex-col gap-10 pb-16">
      {sections.map((section) => (
        <section key={section.integrationId}>
          <TaskSuggestionSectionHeader section={section} />
          <div role="list">
            {section.taskSuggestions.map((suggestion) =>
              suggestion.url === unfoldedUrl ? (
                <UnfoldedTaskSuggestion
                  key={suggestion.url}
                  integrationId={section.integrationId}
                  suggestion={suggestion}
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
        </section>
      ))}
    </div>
  );
}
