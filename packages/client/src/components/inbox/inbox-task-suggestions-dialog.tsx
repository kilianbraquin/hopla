import { IconInbox } from "@tabler/icons-react";
import { useSearchParams } from "react-router";
import { TaskSuggestionSections } from "@/components/inbox/inbox-task-suggestion-sections";
import { ScrollableDialog } from "@/components/scrollable-dialog";
import { StatusIcon } from "@/components/status-icon";
import { SynchronizationButton } from "@/components/synchronization-button";
import { useInbox, useIsInboxAvailable } from "@/lib/inbox";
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

function NoTaskSuggestion() {
  return (
    <p className="py-8 text-center text-sm text-muted-foreground">
      {m.inbox_task_suggestions_none()}
    </p>
  );
}

function OpenTaskSuggestionsDialog() {
  const [, setSearchParams] = useSearchParams();
  const inbox = useInbox();
  useTaskSuggestionsMarkedSeen(inbox?.taskSuggestions);
  const sections = useTaskSuggestionSections(inbox?.taskSuggestions);
  const enabledIntegrationIds = useEnabledSynchronizedIntegrationIds();
  const synchronization = inbox?.synchronization ?? null;
  // An integration that could not be read can hold suggestions: not all of them are handled.
  const areAllIntegrationsSynchronized = areAllSynchronized(synchronization, enabledIntegrationIds);

  return (
    <ScrollableDialog
      title={m.inbox_task_suggestions()}
      icon={<IconInbox aria-hidden />}
      headerActions={
        <SynchronizationButton
          synchronization={synchronization}
          integrationIds={enabledIntegrationIds}
        />
      }
      open
      onOpenChange={(open) => {
        if (!open) {
          setSearchParams(withoutOpenTaskSuggestions);
        }
      }}
    >
      {sections.length > 0 && <TaskSuggestionSections sections={sections} />}
      {sections.length === 0 &&
        synchronization !== null &&
        (areAllIntegrationsSynchronized ? <AllSuggestionsHandled /> : <NoTaskSuggestion />)}
    </ScrollableDialog>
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
