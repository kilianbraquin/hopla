import {
  ConnectionSection,
  ConnectionState,
  type SettingsIntegration,
} from "@/components/settings/settings-integration";
import { JiraConnectionOption } from "@/components/settings/settings-jira-connection";
import { SignalKindsSection } from "@/components/settings/settings-signal-kinds";
import { TaskSuggestionKindsSection } from "@/components/settings/settings-task-suggestion-kinds";
import JiraIcon from "@/icons/brands/jira.svg?react";
import { ATLASSIAN_BLUE } from "@/lib/brand-colors";
import { useJiraConnection } from "@/lib/jira-connection";
import { useIsIntegrationEnabled } from "@/lib/settings";
import { m } from "@/paraglide/messages.js";

function JiraState() {
  const { data: connection, error, isPending } = useJiraConnection();
  const isConnected = error === null && connection?.status === "connected";
  const isUnreachable = error === null && connection?.status === "unreachable";
  return (
    <ConnectionState
      isPending={isPending}
      isConnected={isConnected}
      isUnreachable={isUnreachable}
    />
  );
}

function JiraOptions() {
  const isEnabled = useIsIntegrationEnabled("jira");
  return (
    <>
      {isEnabled && (
        <ConnectionSection>
          <JiraConnectionOption />
        </ConnectionSection>
      )}
      <TaskSuggestionKindsSection integrationId="jira" />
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
