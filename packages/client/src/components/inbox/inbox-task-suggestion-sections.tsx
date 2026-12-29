import { cn } from "cn";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { IgnoreTaskSuggestionButton } from "@/components/inbox/inbox-ignore-task-suggestion-button";
import { OpenTaskSuggestion } from "@/components/inbox/inbox-open-task-suggestion";
import { InboxSection, PENDING_ROW_CLASS_NAME } from "@/components/inbox/inbox-section";
import { LinkServiceIcon } from "@/components/task/task-link-icon";
import { Button } from "@/components/ui/button";
import type { TaskSuggestion } from "@/lib/api";
import { useIgnoreTaskSuggestions } from "@/lib/inbox-task-suggestions";
import { recognizeLink } from "@/lib/links";
import {
  SYNCHRONIZED_INTEGRATIONS,
  useEnabledSynchronizedIntegrationIds,
} from "@/lib/synchronized-integrations";
import { m } from "@/paraglide/messages.js";

// Once the open suggestion is handled, the one after it opens in its place, or else the one before.
function findOpenUrl(
  previousOpenUrl: string | undefined,
  previousUrls: string[],
  urls: string[],
): string | undefined {
  const isStillListed = (url: string) => urls.includes(url);
  const previousIndex = previousUrls.findIndex((url) => url === previousOpenUrl);
  return (
    previousUrls.slice(previousIndex).find(isStillListed) ??
    previousUrls.slice(0, previousIndex).findLast(isStillListed) ??
    urls[0]
  );
}

function useOpenUrl(urls: string[]) {
  const [previous, setPrevious] = useState({ openUrl: urls[0], urls });
  const openUrl = findOpenUrl(previous.openUrl, previous.urls, urls);

  if (urls.join() !== previous.urls.join()) {
    setPrevious({ openUrl, urls });
  }

  return {
    openUrl,
    openSuggestion: (url: string) => setPrevious({ openUrl: url, urls }),
  };
}

function ClosedTaskSuggestion({
  suggestion,
  onOpen,
}: {
  suggestion: TaskSuggestion;
  onOpen: () => void;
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
        onClick={onOpen}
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

export function TaskSuggestionSections({ taskSuggestions }: { taskSuggestions: TaskSuggestion[] }) {
  const sections = useEnabledSynchronizedIntegrationIds()
    .map((id) => ({
      integrationId: id,
      taskSuggestions: taskSuggestions.filter(({ integrationId }) => integrationId === id),
    }))
    .filter((section) => section.taskSuggestions.length > 0);
  const urls = sections.flatMap((section) => section.taskSuggestions.map(({ url }) => url));
  const { openUrl, openSuggestion } = useOpenUrl(urls);
  const openLinkRef = useRef<HTMLAnchorElement>(null);

  // A row that leaves takes the focus with it, and Radix gives it to the dialog, where no key of the
  // rows works.
  useEffect(() => {
    if (document.activeElement?.matches('body, [role="dialog"]') === true) {
      openLinkRef.current?.focus({ preventScroll: true });
    }
  }, [urls.length]);

  function handleKeyDown(event: KeyboardEvent) {
    // The button of a menu opens it with the down arrow.
    if (event.defaultPrevented) {
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const openIndex = urls.findIndex((url) => url === openUrl);
      const nextUrl = urls[openIndex + (event.key === "ArrowDown" ? 1 : -1)];
      if (nextUrl !== undefined) {
        openSuggestion(nextUrl);
      }
    }
  }

  return (
    <div className="flex flex-col gap-2" onKeyDown={handleKeyDown}>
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
              suggestion.url === openUrl ? (
                <OpenTaskSuggestion
                  key={suggestion.url}
                  integrationId={section.integrationId}
                  suggestion={suggestion}
                  linkRef={openLinkRef}
                />
              ) : (
                <ClosedTaskSuggestion
                  key={suggestion.url}
                  suggestion={suggestion}
                  onOpen={() => openSuggestion(suggestion.url)}
                />
              ),
            )}
          </div>
        </InboxSection>
      ))}
    </div>
  );
}
