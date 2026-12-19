import { InboxSignalsOption } from "@/components/settings/settings-inbox-signals";
import { IntegrationCard } from "@/components/settings/settings-integration-card";
import { JiraConnectionOption } from "@/components/settings/settings-jira-connection";
import JiraIcon from "@/icons/brands/jira.svg?react";
import { ATLASSIAN_BLUE } from "@/lib/brand-colors";

export function JiraIntegration() {
  return (
    <IntegrationCard id="jira" name="Jira" icon={JiraIcon} iconClassName={ATLASSIAN_BLUE}>
      <JiraConnectionOption />
      <InboxSignalsOption integrationId="jira" />
    </IntegrationCard>
  );
}
