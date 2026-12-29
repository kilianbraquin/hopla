import { IconInbox } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router";
import { DialogCloseButton } from "@/components/dialog-close-button";
import { EmptyList } from "@/components/empty-list";
import { InboxSynchronizationFailures } from "@/components/inbox/inbox-synchronization";
import { TaskSuggestionSections } from "@/components/inbox/inbox-task-suggestion-sections";
import { SynchronizationButton } from "@/components/synchronization-button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { focusOpenedDialog, restoreFocus } from "@/lib/dialog-focus";
import { inboxQueryOptions, useIsInboxAvailable } from "@/lib/inbox";
import {
  areTaskSuggestionsOpen,
  useTaskSuggestionSections,
  useTaskSuggestionsMarkedSeen,
  withoutOpenTaskSuggestions,
} from "@/lib/inbox-task-suggestions";
import { findSelectedTaskId } from "@/lib/selected-task";
import { useEnabledSynchronizedIntegrationIds } from "@/lib/synchronized-integrations";
import { m } from "@/paraglide/messages.js";

function OpenTaskSuggestionsDialog() {
  const [, setSearchParams] = useSearchParams();
  const { data: inbox, isError } = useQuery(inboxQueryOptions(true));
  useTaskSuggestionsMarkedSeen(inbox?.taskSuggestions);
  const sections = useTaskSuggestionSections(inbox?.taskSuggestions);
  const enabledIntegrationIds = useEnabledSynchronizedIntegrationIds();
  const synchronization = inbox?.synchronization ?? null;

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) {
          setSearchParams(withoutOpenTaskSuggestions);
        }
      }}
    >
      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        // In a narrow window, a toast is as wide as the dialog, which leaves its place below.
        className="@container flex max-h-3/4 flex-col gap-0 overflow-hidden bg-background p-0 text-base text-foreground shadow-2xl ring-0 sm:max-w-180"
        onOpenAutoFocus={focusOpenedDialog}
        onCloseAutoFocus={restoreFocus}
      >
        <header className="flex shrink-0 items-center gap-2 border-b px-4 py-2 @md:px-6">
          <DialogTitle className="flex min-w-0 flex-1 items-center gap-2 text-base font-semibold [&>svg]:size-5 [&>svg]:shrink-0">
            <IconInbox aria-hidden />
            <span className="truncate">{m.inbox_task_suggestions()}</span>
          </DialogTitle>
          <div className="-mr-2 flex items-center gap-2 @md:-mr-3">
            <SynchronizationButton
              synchronization={synchronization}
              integrationIds={enabledIntegrationIds}
            />
            <DialogCloseButton />
          </div>
        </header>
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4 @md:px-6">
          {inbox === undefined && isError && (
            <p className="text-destructive">{m.inbox_load_failed()}</p>
          )}
          {inbox !== undefined && (
            <>
              <InboxSynchronizationFailures
                synchronization={synchronization}
                failureClassName="-mx-2 rounded-md bg-destructive/10 px-2 py-1.5"
              />
              {sections.length === 0 ? (
                <EmptyList icon={<IconInbox aria-hidden />} title={m.inbox_empty()} />
              ) : (
                <TaskSuggestionSections sections={sections} />
              )}
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function TaskSuggestionsDialog() {
  const [searchParams] = useSearchParams();
  const isInboxAvailable = useIsInboxAvailable();

  // The dialog of the selected task takes the place of this one rather than opening over it.
  if (
    !isInboxAvailable ||
    !areTaskSuggestionsOpen(searchParams) ||
    findSelectedTaskId(searchParams) !== null
  ) {
    return null;
  }
  return <OpenTaskSuggestionsDialog />;
}
