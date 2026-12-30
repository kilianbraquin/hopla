import { IconInbox } from "@tabler/icons-react";
import { cn } from "cn";
import { useSearchParams } from "react-router";
import { DialogCloseButton } from "@/components/dialog-close-button";
import { TaskSuggestionSections } from "@/components/inbox/inbox-task-suggestion-sections";
import { StatusIcon } from "@/components/status-icon";
import { SynchronizationButton } from "@/components/synchronization-button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { focusOpenedDialog, restoreFocus } from "@/lib/dialog-focus";
import { useHasInboxLoadFailed, useInbox, useIsInboxAvailable } from "@/lib/inbox";
import {
  areTaskSuggestionsOpen,
  useTaskSuggestionSections,
  useTaskSuggestionsMarkedSeen,
  withoutOpenTaskSuggestions,
} from "@/lib/inbox-task-suggestions";
import { findSelectedTaskId } from "@/lib/selected-task";
import { areAllSynchronized } from "@/lib/synchronization";
import { useEnabledSynchronizedIntegrationIds } from "@/lib/synchronized-integrations";
import { m } from "@/paraglide/messages.js";

function AllSuggestionsHandled() {
  return (
    <p className="flex flex-col items-center gap-3 py-8 text-sm font-medium [&>svg]:size-8">
      <StatusIcon status="DONE" />
      {m.inbox_all_handled()}
    </p>
  );
}

const MESSAGE_CLASS_NAME = "py-8 text-center text-sm";

function NoTaskSuggestion() {
  return (
    <p className={cn(MESSAGE_CLASS_NAME, "text-muted-foreground")}>
      {m.inbox_task_suggestions_none()}
    </p>
  );
}

function InboxLoadFailed() {
  return <p className={cn(MESSAGE_CLASS_NAME, "text-destructive")}>{m.inbox_load_failed()}</p>;
}

function OpenTaskSuggestionsDialog() {
  const [, setSearchParams] = useSearchParams();
  const inbox = useInbox();
  const hasInboxLoadFailed = useHasInboxLoadFailed();
  useTaskSuggestionsMarkedSeen(inbox?.taskSuggestions);
  const sections = useTaskSuggestionSections(inbox?.taskSuggestions);
  const enabledIntegrationIds = useEnabledSynchronizedIntegrationIds();
  const synchronization = inbox?.synchronization ?? null;
  // An integration that could not be read can hold suggestions: not all of them are handled.
  const areAllIntegrationsSynchronized = areAllSynchronized(synchronization, enabledIntegrationIds);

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
        <div className="min-h-0 flex-1 overflow-y-auto p-4 @md:px-6">
          {hasInboxLoadFailed && <InboxLoadFailed />}
          {sections.length > 0 && <TaskSuggestionSections sections={sections} />}
          {sections.length === 0 &&
            synchronization !== null &&
            (areAllIntegrationsSynchronized ? <AllSuggestionsHandled /> : <NoTaskSuggestion />)}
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
