import { cn } from "cn";
import { useTransition } from "react";
import { Navigate, useNavigate, useParams } from "react-router";
import { CLAUDE_CODE_INTEGRATION } from "@/components/settings/settings-claude-code";
import { SettingsDetailHeader } from "@/components/settings/settings-detail-header";
import { GITHUB_INTEGRATION } from "@/components/settings/settings-github";
import { EnabledState, type SettingsIntegration } from "@/components/settings/settings-integration";
import { JIRA_INTEGRATION } from "@/components/settings/settings-jira";
import { SettingsLinkRow, SettingsList } from "@/components/settings/settings-surface";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import type { IntegrationId } from "@/lib/api";
import { useSettings, useUpdateSettings } from "@/lib/settings";
import { integrationSettingsUrl, SETTINGS_INTEGRATIONS_URL } from "@/lib/settings-page";
import { toggleValue } from "@/lib/toggle-value";
import { m } from "@/paraglide/messages.js";

const INTEGRATIONS: SettingsIntegration[] = [
  CLAUDE_CODE_INTEGRATION,
  JIRA_INTEGRATION,
  GITHUB_INTEGRATION,
];

function IntegrationLabel({ integration }: { integration: SettingsIntegration }) {
  const { name, summary, icon: Icon, iconClassName } = integration;
  return (
    <>
      <Icon className={cn("size-5 shrink-0", iconClassName)} aria-hidden />
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{name}</span>
        <span className="block text-muted-foreground">{summary}</span>
      </span>
    </>
  );
}

function EnabledIntegrationRow({ integration }: { integration: SettingsIntegration }) {
  const { State = EnabledState } = integration;
  return (
    <SettingsLinkRow to={integrationSettingsUrl(integration.id)}>
      <IntegrationLabel integration={integration} />
      <State />
    </SettingsLinkRow>
  );
}

function DisabledIntegrationRow({
  integration,
  onEnable,
}: {
  integration: SettingsIntegration;
  onEnable: () => void;
}) {
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <IntegrationLabel integration={integration} />
      <Button
        variant="outline"
        size="sm"
        aria-label={m.integration_enable({ name: integration.name })}
        onClick={onEnable}
      >
        {m.action_enable()}
      </Button>
    </div>
  );
}

function IntegrationRow({
  integration,
  enabledIntegrations,
}: {
  integration: SettingsIntegration;
  enabledIntegrations: IntegrationId[];
}) {
  const updateSettings = useUpdateSettings();
  const navigate = useNavigate();
  const [isOpeningSettings, startOpeningSettings] = useTransition();
  const { id } = integration;

  // The router navigates in a transition, which React renders after the changed settings: the row
  // would show as enabled for an instant before the page of the integration replaces the list.
  if (enabledIntegrations.includes(id) && !isOpeningSettings) {
    return <EnabledIntegrationRow integration={integration} />;
  }
  return (
    <DisabledIntegrationRow
      integration={integration}
      onEnable={() => {
        updateSettings.mutate({ enabledIntegrations: [...enabledIntegrations, id] });
        startOpeningSettings(() => navigate(integrationSettingsUrl(id)));
      }}
    />
  );
}

function DisabledHint() {
  return <p className="px-1 text-sm text-muted-foreground">{m.integration_disabled_hint()}</p>;
}

export function IntegrationSettingsList() {
  const enabledIntegrations = useSettings()?.enabledIntegrations;

  if (enabledIntegrations === undefined) {
    return null;
  }
  return (
    <SettingsList>
      {INTEGRATIONS.map((integration) => (
        <li key={integration.id}>
          <IntegrationRow integration={integration} enabledIntegrations={enabledIntegrations} />
        </li>
      ))}
    </SettingsList>
  );
}

export function IntegrationSettings() {
  const { integrationId } = useParams();
  const enabledIntegrations = useSettings()?.enabledIntegrations;
  const updateSettings = useUpdateSettings();
  const integration = INTEGRATIONS.find((candidate) => candidate.id === integrationId);

  if (integration === undefined) {
    return <Navigate to={SETTINGS_INTEGRATIONS_URL} replace />;
  }
  if (enabledIntegrations === undefined) {
    return null;
  }
  const {
    id,
    name,
    summary,
    icon: Icon,
    iconClassName,
    Options,
    OptionsWhileDisabled = DisabledHint,
  } = integration;
  const isEnabled = enabledIntegrations.includes(id);

  return (
    <div className="flex flex-col gap-6">
      <SettingsDetailHeader
        backLabel={m.settings_integrations_all()}
        backUrl={SETTINGS_INTEGRATIONS_URL}
        icon={<Icon className={iconClassName} aria-hidden />}
        name={name}
        summary={summary}
      >
        <Switch
          checked={isEnabled}
          onCheckedChange={() =>
            updateSettings.mutate({ enabledIntegrations: toggleValue(enabledIntegrations, id) })
          }
          aria-label={m.integration_enable({ name })}
        />
      </SettingsDetailHeader>
      {isEnabled ? <Options /> : <OptionsWhileDisabled />}
    </div>
  );
}
