import { IconX } from "@tabler/icons-react";
import { cn } from "cn";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { OpenTaskSuggestion } from "@/components/inbox/inbox-open-task-suggestion";
import {
  InboxRowAction,
  InboxSection,
  InboxSectionAction,
  PENDING_ROW_CLASS_NAME,
} from "@/components/inbox/inbox-section";
import { useReadLinksOfEnabledIntegrations } from "@/components/read-links";
import { LinkServiceIcon } from "@/components/task/task-link-icon";
import type { TaskSuggestion } from "@/lib/api";
import { useIgnoreTaskSuggestions } from "@/lib/inbox-task-suggestions";
import {
  SYNCHRONIZED_INTEGRATIONS,
  type SynchronizedIntegrationId,
  useEnabledSynchronizedIntegrationIds,
} from "@/lib/synchronized-integrations";
import { m } from "@/paraglide/messages.js";

// Once the open suggestion is handled, the one after it opens in its place, or else the one before.
function findOpenUrl(
  previousOpenUrl: string | undefined,
  previousUrls: string[],
  urls: string[],
): string | undefined {
  const previousIndex = previousUrls.findIndex((url) => url === previousOpenUrl);
  const previousUrlsByDistance = [
    ...previousUrls.slice(Math.max(previousIndex, 0)),
    ...previousUrls.slice(0, Math.max(previousIndex, 0)).reverse(),
  ];
  return previousUrlsByDistance.find((url) => urls.includes(url)) ?? urls[0];
}

function useOpenUrl(urls: string[]) {
  const [previous, setPrevious] = useState({ openUrl: urls[0], urls });
  const openUrl = findOpenUrl(previous.openUrl, previous.urls, urls);

  if (openUrl !== previous.openUrl || urls.join() !== previous.urls.join()) {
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
  const [readLink] = useReadLinksOfEnabledIntegrations([suggestion.url]);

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
          {readLink?.reference}
        </span>
      </button>
      <span className="py-1 pl-2 pointer-coarse:py-2">
        <InboxRowAction
          label={m.inbox_ignore()}
          icon={<IconX aria-hidden />}
          onClick={() => ignore.mutate([suggestion.url])}
        />
      </span>
    </div>
  );
}

function IgnoreAllAction({ taskSuggestions }: { taskSuggestions: TaskSuggestion[] }) {
  const ignoreAll = useIgnoreTaskSuggestions();
  return (
    <InboxSectionAction
      label={m.inbox_ignore_all()}
      onClick={() => ignoreAll.mutate(taskSuggestions.map((suggestion) => suggestion.url))}
    />
  );
}

type TaskSuggestionSection = {
  integrationId: SynchronizedIntegrationId;
  taskSuggestions: TaskSuggestion[];
};

export function TaskSuggestionSections({ taskSuggestions }: { taskSuggestions: TaskSuggestion[] }) {
  const sections: TaskSuggestionSection[] = useEnabledSynchronizedIntegrationIds()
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
