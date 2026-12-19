import { useQuery } from "@tanstack/react-query";
import { InboxSettingsLink } from "@/components/inbox/inbox-settings-link";
import { InboxSignaledTasks } from "@/components/inbox/inbox-signaled-tasks";
import {
  InboxSynchronizationButton,
  InboxSynchronizationFailures,
} from "@/components/inbox/inbox-synchronization";
import { InboxTaskSuggestions } from "@/components/inbox/inbox-task-suggestions";
import { PageColumn, PageMessage } from "@/components/layout/page";
import { PageActions, PageHeader, PageTitle } from "@/components/layout/page-header";
import { SelectedTaskDialog } from "@/components/task/task-dialog";
import { TaskDialogNavigation } from "@/components/task/task-dialog-navigation";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { inboxQueryOptions, useIsInboxAvailable } from "@/lib/inbox";
import { INBOX_PAGE } from "@/lib/inbox-page";
import { useSettings } from "@/lib/settings";
import { SETTINGS_INTEGRATIONS_URL } from "@/lib/settings-page";
import { m } from "@/paraglide/messages.js";

export function InboxPage() {
  const settings = useSettings();
  const isInboxAvailable = useIsInboxAvailable();
  const { data: inbox, isError } = useQuery(inboxQueryOptions(isInboxAvailable));

  if (settings === undefined) {
    return null;
  }
  if (!isInboxAvailable) {
    return (
      <PageMessage className="text-muted-foreground">
        {m.inbox_unavailable()}
        {" · "}
        <InboxSettingsLink to={SETTINGS_INTEGRATIONS_URL}>
          {m.inbox_enable_integrations()}
        </InboxSettingsLink>
      </PageMessage>
    );
  }
  if (inbox === undefined) {
    return isError ? (
      <PageMessage className="text-destructive">{m.inbox_load_failed()}</PageMessage>
    ) : null;
  }

  const { signaledTasks, taskSuggestions, synchronization } = inbox;
  return (
    <PageColumn>
      <PageHeader className="mb-6">
        <PageTitle title={INBOX_PAGE.title} icon={INBOX_PAGE.icon} />
        <PageActions>
          <InboxSynchronizationButton synchronization={synchronization} />
        </PageActions>
      </PageHeader>
      <InboxSynchronizationFailures synchronization={synchronization} />
      {signaledTasks.length === 0 && taskSuggestions.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">{INBOX_PAGE.icon}</EmptyMedia>
            <EmptyTitle>{m.inbox_empty()}</EmptyTitle>
            <EmptyDescription>{m.inbox_empty_description()}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="flex flex-col gap-6">
          <InboxSignaledTasks signaledTasks={signaledTasks} />
          <InboxTaskSuggestions taskSuggestions={taskSuggestions} />
        </div>
      )}
      <SelectedTaskDialog
        renderNavigation={(selectedTaskId) => (
          <TaskDialogNavigation
            selectedTaskId={selectedTaskId}
            listedTaskIds={signaledTasks.map((task) => task.id)}
          />
        )}
      />
    </PageColumn>
  );
}
