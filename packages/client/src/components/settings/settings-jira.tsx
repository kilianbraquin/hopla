import {
  ConnectionSection,
  ConnectionState,
  type SettingsIntegration,
} from "@/components/settings/settings-integration";
import { JiraConnectionOption } from "@/components/settings/settings-jira-connection";
import { LinkActivitySection } from "@/components/settings/settings-link-activity";
import { TaskSuggestionKindsSection } from "@/components/settings/settings-task-suggestion-kinds";
import JiraIcon from "@/icons/brands/jira.svg?react";
import { ATLASSIAN_BLUE } from "@/lib/brand-colors";
import { useJiraConnection } from "@/lib/jira-connection";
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
  return (
    <>
      <ConnectionSection>
        <JiraConnectionOption />
      </ConnectionSection>
      <TaskSuggestionKindsSection integrationId="jira" />
      <LinkActivitySection
        integrationId="jira"
        activityLabels={[
          { activity: "comments", label: m.integration_link_activity_comments() },
          { activity: "contentChanges", label: m.integration_jira_link_activity_content_changes() },
          { activity: "statusChanges", label: m.integration_jira_link_activity_status_changes() },
        ]}
      />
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
