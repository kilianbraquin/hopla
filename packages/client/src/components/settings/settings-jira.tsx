import { InboxSignalsOption } from "@/components/settings/settings-inbox-signals";
import {
  ConnectionFailureIndicator,
  IntegrationCard,
} from "@/components/settings/settings-integration-card";
import {
  JiraConnectionOption,
  STORED_CONNECTION_FAILURES,
} from "@/components/settings/settings-jira-connection";
import JiraIcon from "@/icons/brands/jira.svg?react";
import { ATLASSIAN_BLUE } from "@/lib/brand-colors";
import { useJiraConnection } from "@/lib/jira-connection";
import { m } from "@/paraglide/messages.js";

function JiraConnectionFailureIndicator() {
  const { data: connection, error } = useJiraConnection();

  if (error !== null) {
    return <ConnectionFailureIndicator failure={m.integration_jira_connection_load_failed()} />;
  }
  if (connection === undefined) {
    return null;
  }
  if (connection === null) {
    return <ConnectionFailureIndicator failure={m.integration_jira_connection_none()} />;
  }
  if (connection.status === "connected") {
    return null;
  }
  return <ConnectionFailureIndicator failure={STORED_CONNECTION_FAILURES[connection.status]} />;
}

export function JiraIntegration() {
  return (
    <IntegrationCard
      id="jira"
      name="Jira"
      icon={JiraIcon}
      iconClassName={ATLASSIAN_BLUE}
      connectionFailureIndicator={<JiraConnectionFailureIndicator />}
    >
      <JiraConnectionOption />
      <InboxSignalsOption integrationId="jira" />
    </IntegrationCard>
  );
}
