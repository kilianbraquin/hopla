import { useQuery } from "@tanstack/react-query";
import { InboxSettingsLink } from "@/components/inbox/inbox-settings-link";
import {
  HIGHLIGHTED_FAILURE_CLASS_NAME,
  InboxSynchronizationFailures,
} from "@/components/inbox/inbox-synchronization";
import { InboxTaskSuggestions } from "@/components/inbox/inbox-task-suggestions";
import { PageColumn, PageMessage } from "@/components/layout/page";
import { PageActions, PageHeader, PageTitle } from "@/components/layout/page-header";
import { SynchronizationButton } from "@/components/synchronization-button";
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
import { useSettings } from "@/lib/settings";
import { SETTINGS_INTEGRATIONS_URL } from "@/lib/settings-page";
import {
  SYNCHRONIZED_INTEGRATIONS,
  useEnabledSynchronizedIntegrationIds,
} from "@/lib/synchronized-integrations";
import { m } from "@/paraglide/messages.js";
import { getLocale } from "@/paraglide/runtime.js";

const suggestionsFormat = new Intl.ListFormat(getLocale(), { type: "conjunction" });

function useEmptyInboxDescription(): string {
  const suggestions = useEnabledSynchronizedIntegrationIds().map(
    (id) => SYNCHRONIZED_INTEGRATIONS[id].taskSuggestionsDescription,
  );
  return m.inbox_empty_description({ suggestions: suggestionsFormat.format(suggestions) });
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
          <SynchronizationButton
            synchronization={synchronization}
            // Its label ends where the actions of the sections do.
            className="-mr-1.5"
          />
        </PageActions>
      </PageHeader>
      <InboxSynchronizationFailures
        synchronization={synchronization}
        className="mb-6"
        failureClassName={HIGHLIGHTED_FAILURE_CLASS_NAME}
      />
      {taskSuggestions.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">{INBOX_PAGE.icon}</EmptyMedia>
            <EmptyTitle>{m.inbox_empty()}</EmptyTitle>
            <EmptyDescription className="first-letter:uppercase">
              {emptyInboxDescription}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <InboxTaskSuggestions taskSuggestions={taskSuggestions} />
      )}
      <SelectedTaskDialog />
    </PageColumn>
  );
}
