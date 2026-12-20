import { useQuery } from "@tanstack/react-query";
import { InboxSettingsLink } from "@/components/inbox/inbox-settings-link";
import {
  InboxSynchronizationButton,
  InboxSynchronizationFailures,
} from "@/components/inbox/inbox-synchronization";
import { InboxTaskSuggestions } from "@/components/inbox/inbox-task-suggestions";
import { PageColumn, PageMessage } from "@/components/layout/page";
import { PageActions, PageHeader, PageTitle } from "@/components/layout/page-header";
import { SelectedTaskDialog } from "@/components/task/task-dialog";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { inboxQueryOptions, useIsInboxAvailable } from "@/lib/inbox";
import { INBOX_PAGE } from "@/lib/inbox-page";
import { useIsIntegrationEnabled, useSettings } from "@/lib/settings";
import { SETTINGS_INTEGRATIONS_URL } from "@/lib/settings-page";
import { m } from "@/paraglide/messages.js";

function useEmptyInboxDescription(): string {
  const isJiraEnabled = useIsIntegrationEnabled("jira");
  const isGithubEnabled = useIsIntegrationEnabled("github");
  if (!isGithubEnabled) {
    return m.inbox_empty_description_jira();
  }
  if (!isJiraEnabled) {
    return m.inbox_empty_description_github();
  }
  return m.inbox_empty_description();
}

export function InboxPage() {
  const settings = useSettings();
  const isInboxAvailable = useIsInboxAvailable();
  const { data: inbox, isError } = useQuery(inboxQueryOptions(isInboxAvailable));
  const emptyInboxDescription = useEmptyInboxDescription();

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

  const { taskSuggestions, synchronization } = inbox;
  return (
    <PageColumn>
      <PageHeader className="mb-6">
        <PageTitle title={INBOX_PAGE.title} icon={INBOX_PAGE.icon} />
        <PageActions>
          <InboxSynchronizationButton synchronization={synchronization} />
        </PageActions>
      </PageHeader>
      <InboxSynchronizationFailures synchronization={synchronization} />
      {taskSuggestions.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">{INBOX_PAGE.icon}</EmptyMedia>
            <EmptyTitle>{m.inbox_empty()}</EmptyTitle>
            <EmptyDescription>{emptyInboxDescription}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <InboxTaskSuggestions taskSuggestions={taskSuggestions} />
      )}
      <SelectedTaskDialog renderNavigation={() => null} />
    </PageColumn>
  );
}
