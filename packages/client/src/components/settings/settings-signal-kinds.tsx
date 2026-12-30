import type { Settings } from "@/lib/api";
import { IntegrationSwitchRow } from "@/components/settings/settings-integration";
import { SettingsSection, SettingsSurface } from "@/components/settings/settings-surface";
import { useSettings, useUpdateSettings } from "@/lib/settings";
import type { SynchronizedIntegrationId } from "@/lib/synchronized-integrations";
import { toggleValue } from "@/lib/toggle-value";
import { m } from "@/paraglide/messages.js";

type EnabledSignalKinds = Settings["enabledSignalKinds"];
type SignalKind = EnabledSignalKinds[SynchronizedIntegrationId][number];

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

const SIGNAL_KINDS_ALWAYS_SHOWN_ON_LINK: SignalKind[] = ["status", "checks"];

export function SignalKindsSection({
  integrationId,
}: {
  integrationId: SynchronizedIntegrationId;
}) {
  const enabledSignalKinds = useSettings()?.enabledSignalKinds;
  const updateSettings = useUpdateSettings();

  if (enabledSignalKinds === undefined) {
    return null;
  }
  const enabledKinds: SignalKind[] = enabledSignalKinds[integrationId];

  return (
    <SettingsSection
      title={m.integration_signals()}
      description={m.integration_signals_description()}
    >
      <SettingsSurface>
        {SIGNAL_KINDS_BY_INTEGRATION_ID[integrationId].map((kind) => {
          const isKindEnabled = enabledKinds.includes(kind);
          return (
            <IntegrationSwitchRow
              key={kind}
              integrationId={integrationId}
              label={SIGNAL_KIND_LABELS[kind]}
              detail={
                !isKindEnabled && SIGNAL_KINDS_ALWAYS_SHOWN_ON_LINK.includes(kind)
                  ? m.integration_signal_always_shown_on_link()
                  : undefined
              }
              checked={isKindEnabled}
              onCheckedChange={() =>
                updateSettings.mutate({
                  enabledSignalKinds: {
                    ...enabledSignalKinds,
                    [integrationId]: toggleValue(enabledKinds, kind),
                  },
                })
              }
            />
          );
        })}
      </SettingsSurface>
    </SettingsSection>
  );
}
