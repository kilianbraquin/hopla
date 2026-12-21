import {
  ConnectionState,
  type SettingsIntegration,
} from "@/components/settings/settings-integration";
import { JiraConnectionSection } from "@/components/settings/settings-jira-connection";
import { SignalKindsSection } from "@/components/settings/settings-signal-kinds";
import JiraIcon from "@/icons/brands/jira.svg?react";
import { ATLASSIAN_BLUE } from "@/lib/brand-colors";
import { useJiraConnection } from "@/lib/jira-connection";
import { m } from "@/paraglide/messages.js";

function JiraState() {
  const { data: connection, error } = useJiraConnection();

  if (error !== null) {
    return <ConnectionState isConnected={false} />;
  }
  return (
    <ConnectionState
      isConnected={connection === undefined ? undefined : connection?.status === "connected"}
    />
  );
}

function JiraOptions() {
  return (
    <>
      <JiraConnectionSection />
      <SignalKindsSection integrationId="jira" />
    </>
  );
}

export const JIRA_INTEGRATION: SettingsIntegration = {
  id: "jira",
  name: "Jira",
  summary: m.integration_jira_summary(),
  icon: JiraIcon,
  iconClassName: ATLASSIAN_BLUE,
  State: JiraState,
  Options: JiraOptions,
};
