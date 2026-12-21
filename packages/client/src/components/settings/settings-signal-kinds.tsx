import type { Settings } from "@/lib/api";
import { SettingsSection, SettingsSurface } from "@/components/settings/settings-surface";
import { Switch } from "@/components/ui/switch";
import { useSettings, useUpdateSettings } from "@/lib/settings";
import { m } from "@/paraglide/messages.js";

type EnabledSignalKinds = Settings["enabledSignalKinds"];
type SignalIntegrationId = keyof EnabledSignalKinds;
type SignalKind = EnabledSignalKinds[SignalIntegrationId][number];

const SIGNAL_KIND_LABELS: Record<SignalKind, string> = {
  status: m.integration_signal_status(),
  comments: m.integration_signal_comments(),
  checks: m.integration_signal_checks(),
};

// Jira tells no state of a continuous integration.
const SIGNAL_KINDS_BY_INTEGRATION_ID: EnabledSignalKinds = {
  jira: ["status", "comments"],
  github: ["status", "comments", "checks"],
};

function SignalSwitches({
  integrationId,
  enabledSignalKinds,
}: {
  integrationId: SignalIntegrationId;
  enabledSignalKinds: EnabledSignalKinds;
}) {
  const updateSettings = useUpdateSettings();
  const enabledKinds: SignalKind[] = enabledSignalKinds[integrationId];

  function saveEnabledKinds(kinds: SignalKind[]) {
    updateSettings.mutate({
      enabledSignalKinds: { ...enabledSignalKinds, [integrationId]: kinds },
    });
  }

  return (
    <SettingsSection
      title={m.integration_signals()}
      description={m.integration_signals_description()}
    >
      <SettingsSurface>
        {SIGNAL_KINDS_BY_INTEGRATION_ID[integrationId].map((kind) => (
          <label key={kind} className="flex items-center justify-between gap-2 px-4 py-3">
            {SIGNAL_KIND_LABELS[kind]}
            <Switch
              checked={enabledKinds.includes(kind)}
              onCheckedChange={(isNowEnabled) =>
                saveEnabledKinds(
                  isNowEnabled
                    ? [...enabledKinds, kind]
                    : enabledKinds.filter((enabledKind) => enabledKind !== kind),
                )
              }
            />
          </label>
        ))}
      </SettingsSurface>
    </SettingsSection>
  );
}

export function SignalKindsSection({ integrationId }: { integrationId: SignalIntegrationId }) {
  const enabledSignalKinds = useSettings()?.enabledSignalKinds;

  return enabledSignalKinds === undefined ? null : (
    <SignalSwitches integrationId={integrationId} enabledSignalKinds={enabledSignalKinds} />
  );
}
