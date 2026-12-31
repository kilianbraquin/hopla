import { IconInbox } from "@tabler/icons-react";
import { useHotkey } from "@tanstack/react-hotkeys";
import { useSearchParams } from "react-router";
import { CloseButton } from "@/components/close-button";
import { EmptyList } from "@/components/empty-list";
import { FailureList } from "@/components/failure-list";
import { InboxFailuresIndicator } from "@/components/inbox/inbox-failures-indicator";
import { TaskSuggestionSections } from "@/components/inbox/inbox-task-suggestion-sections";
import { PageColumn } from "@/components/layout/page";
import { PageActions, PageHeader, PageTitle } from "@/components/layout/page-header";
import { StatusIcon } from "@/components/status-icon";
import { SynchronizationButton } from "@/components/synchronization-button";
import { SelectedTaskDialog } from "@/components/task/task-dialog";
import { useIsAnyDialogOpen } from "@/lib/foreground-dialog";
import { useInbox } from "@/lib/inbox";
import {
  useTaskSuggestionSections,
  useTaskSuggestionsMarkedSeen,
  withoutOpenTaskSuggestions,
} from "@/lib/inbox-task-suggestions";
import {
  areAllSynchronized,
  listSynchronizationFailures,
  type SynchronizationFailure,
} from "@/lib/synchronization";
import { useEnabledSynchronizedIntegrationIds } from "@/lib/synchronized-integrations";
import { m } from "@/paraglide/messages.js";

function AllSuggestionsHandled() {
  return (
    <EmptyList
      icon={<StatusIcon status="DONE" />}
      title={m.inbox_all_handled()}
      description={m.inbox_task_suggestions_empty_description()}
    />
  );
}

function NoTaskSuggestion({ failures }: { failures: SynchronizationFailure[] }) {
  // An integration that was just enabled is neither read nor failed until its first synchronization.
  const hasFailures = failures.length > 0;
  // A service out of reach is told quietly, as by the icon of the header: nothing in the settings fixes it.
  const areAllUnreachable = failures.every(({ isUnreachable }) => isUnreachable);
  return (
    <EmptyList
      icon={<IconInbox aria-hidden />}
      title={m.inbox_task_suggestions_none()}
      description={
        hasFailures ? (
          <FailureList
            labels={failures.map(({ label }) => label)}
            className={areAllUnreachable ? undefined : "text-destructive"}
          />
        ) : undefined
      }
    />
  );
}

export function TaskSuggestions() {
  const [, setSearchParams] = useSearchParams();
  const isAnyDialogOpen = useIsAnyDialogOpen();
  const inbox = useInbox();
  // A suggestion that comes behind a dialog is not shown to the user until it closes.
  useTaskSuggestionsMarkedSeen(isAnyDialogOpen ? undefined : inbox?.taskSuggestions);
  const sections = useTaskSuggestionSections(inbox?.taskSuggestions);
  const enabledIntegrationIds = useEnabledSynchronizedIntegrationIds();
  const synchronization = inbox?.synchronization ?? null;
  // An integration that could not be read can hold suggestions: not all of them are handled.
  const areAllIntegrationsSynchronized = areAllSynchronized(synchronization, enabledIntegrationIds);
  const failures = listSynchronizationFailures(synchronization, enabledIntegrationIds);

  function close() {
    setSearchParams(withoutOpenTaskSuggestions);
  }

  // Escape closes an open menu or tooltip first, and cancels the move of a project in the sidebar.
  useHotkey("Escape", close, { enabled: !isAnyDialogOpen, ignoreDefaultPrevented: true });

  return (
    <PageColumn>
      <PageHeader className="mb-6">
        <PageTitle title={m.inbox_task_suggestions_short()} icon={<IconInbox aria-hidden />} />
        <PageActions className="-mr-2">
          <InboxFailuresIndicator />
          <SynchronizationButton
            synchronization={synchronization}
            integrationIds={enabledIntegrationIds}
          />
          <CloseButton onClick={close} />
        </PageActions>
      </PageHeader>
      {sections.length > 0 && <TaskSuggestionSections sections={sections} />}
      {sections.length === 0 &&
        synchronization !== null &&
        (areAllIntegrationsSynchronized ? (
          <AllSuggestionsHandled />
        ) : (
          <NoTaskSuggestion failures={failures} />
        ))}
      <SelectedTaskDialog />
    </PageColumn>
  );
}
