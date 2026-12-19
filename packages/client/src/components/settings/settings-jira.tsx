import { InboxSignalsOption } from "@/components/settings/settings-inbox-signals";
import {
  ConnectionFailureIndicator,
  IntegrationCard,
} from "@/components/settings/settings-integration-card";
import { JiraConnectionOption } from "@/components/settings/settings-jira-connection";
import JiraIcon from "@/icons/brands/jira.svg?react";
import { ATLASSIAN_BLUE } from "@/lib/brand-colors";
import { useJiraConnection } from "@/lib/jira-connection";

function JiraConnectionFailureIndicator() {
  const { data: connection, error } = useJiraConnection();
  const hasFailed =
    error !== null ||
    (connection !== undefined && connection !== null && connection.status !== "connected");

  return hasFailed ? <ConnectionFailureIndicator /> : null;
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
