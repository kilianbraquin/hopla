import { IconInbox } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { useSearchParams } from "react-router";
import { DialogCloseButton } from "@/components/dialog-close-button";
import {
  HIGHLIGHTED_FAILURE_CLASS_NAME,
  InboxSynchronizationFailures,
} from "@/components/inbox/inbox-synchronization";
import { TaskSuggestionSections } from "@/components/inbox/inbox-task-suggestion-sections";
import { SynchronizationIconButton } from "@/components/synchronization-button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { restoreFocus } from "@/lib/dialog-focus";
import { inboxQueryOptions, useIsInboxAvailable } from "@/lib/inbox";
import {
  areTaskSuggestionsOpen,
  useTaskSuggestionsMarkedSeen,
  withoutOpenTaskSuggestions,
} from "@/lib/inbox-task-suggestions";
import { findSelectedTaskId } from "@/lib/selected-task";
import { listSynchronizationFailures } from "@/lib/synchronization";
import { useEnabledSynchronizedIntegrationIds } from "@/lib/synchronized-integrations";
import { m } from "@/paraglide/messages.js";

function OpenTaskSuggestionsDialog({
  onClose,
  onNothingLeft,
}: {
  onClose: () => void;
  onNothingLeft: () => void;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const { data: inbox, isError } = useQuery(inboxQueryOptions(true));
  useTaskSuggestionsMarkedSeen(inbox?.taskSuggestions);
  const enabledIntegrationIds = useEnabledSynchronizedIntegrationIds();
  const synchronization = inbox?.synchronization ?? null;
  const isNothingLeft =
    inbox !== undefined &&
    inbox.taskSuggestions.length === 0 &&
    listSynchronizationFailures(synchronization, enabledIntegrationIds).length === 0;

  useEffect(() => {
    if (isNothingLeft) {
      onNothingLeft();
    }
  }, [isNothingLeft, onNothingLeft]);

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <DialogContent
        ref={dialogRef}
        showCloseButton={false}
        aria-describedby={undefined}
        // Held by its top: a centered dialog would move the next suggestion away from the pointer each
        // time one is handled. In a narrow window, it leaves its place to a toast, which is as wide.
        className="@container top-4 flex max-h-[calc(100svh-(--spacing(26)))] translate-y-0 flex-col gap-0 overflow-hidden bg-background p-0 text-base text-foreground shadow-2xl ring-0 sm:top-1/4 sm:max-h-[calc(75svh-(--spacing(8)))] sm:max-w-180"
        onOpenAutoFocus={(event) => {
          // Focusing the first button of the dialog would open its tooltip.
          event.preventDefault();
          dialogRef.current?.focus();
        }}
        onCloseAutoFocus={restoreFocus}
      >
        <header className="flex shrink-0 items-center gap-2 border-b px-4 py-2 @md:px-6">
          <DialogTitle className="flex min-w-0 flex-1 items-center gap-2 text-base font-semibold [&>svg]:size-5 [&>svg]:shrink-0">
            <IconInbox aria-hidden />
            <span className="truncate">{m.inbox_task_suggestions()}</span>
          </DialogTitle>
          <div className="-mr-2 flex items-center gap-2 @md:-mr-3">
            <SynchronizationIconButton
              synchronization={synchronization}
              integrationIds={enabledIntegrationIds}
            />
            <DialogCloseButton />
          </div>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4 @md:px-6">
          {inbox === undefined && isError && (
            <p className="pt-4 text-destructive">{m.inbox_load_failed()}</p>
          )}
          {inbox !== undefined && (
            <>
              <InboxSynchronizationFailures
                synchronization={synchronization}
                className="pt-4"
                failureClassName={HIGHLIGHTED_FAILURE_CLASS_NAME}
              />
              {inbox.taskSuggestions.length === 0 ? (
                <Empty>
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <IconInbox aria-hidden />
                    </EmptyMedia>
                    <EmptyTitle>{m.inbox_empty()}</EmptyTitle>
                  </EmptyHeader>
                </Empty>
              ) : (
                <TaskSuggestionSections taskSuggestions={inbox.taskSuggestions} />
              )}
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function TaskSuggestionsDialog() {
  const [searchParams, setSearchParams] = useSearchParams();
  const isInboxAvailable = useIsInboxAvailable();

  // The dialog of the selected task takes the place of this one rather than opening over it.
  if (
    !isInboxAvailable ||
    !areTaskSuggestionsOpen(searchParams) ||
    findSelectedTaskId(searchParams) !== null
  ) {
    return null;
  }
  return (
    <OpenTaskSuggestionsDialog
      onClose={() => setSearchParams(withoutOpenTaskSuggestions)}
      // The entry of the history is replaced: the Back button would lead to a dialog that closes at
      // once.
      onNothingLeft={() => setSearchParams(withoutOpenTaskSuggestions, { replace: true })}
    />
  );
}
