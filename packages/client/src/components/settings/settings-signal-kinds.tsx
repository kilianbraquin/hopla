import type { Settings } from "@/lib/api";
import {
  SettingsSection,
  SettingsSurface,
  SettingsSwitchRow,
} from "@/components/settings/settings-surface";
import { useSettings, useUpdateSettings } from "@/lib/settings";
import {
  SYNCHRONIZED_INTEGRATIONS,
  type SynchronizedIntegrationId,
} from "@/lib/synchronized-integrations";
import { toggleValue } from "@/lib/toggle-value";
import { m } from "@/paraglide/messages.js";

type SignalKind = Settings["enabledSignalKinds"][SynchronizedIntegrationId][number];

const SIGNAL_KIND_LABELS: Record<SignalKind, string> = {
  status: m.integration_signal_status(),
  comments: m.integration_signal_comments(),
  checks: m.integration_signal_checks(),
};

// A link shows its status and its checks whether or not they are new, and never its comments.
const DISABLED_SIGNAL_KIND_DESCRIPTIONS: Partial<Record<SignalKind, string>> = {
  status: m.integration_signal_still_shown_on_link(),
  checks: m.integration_signal_still_shown_on_link(),
};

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
        {SYNCHRONIZED_INTEGRATIONS[integrationId].signalKinds.map((kind) => {
          const isKindEnabled = enabledKinds.includes(kind);
          return (
            <SettingsSwitchRow
              key={kind}
              label={SIGNAL_KIND_LABELS[kind]}
              description={isKindEnabled ? undefined : DISABLED_SIGNAL_KIND_DESCRIPTIONS[kind]}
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
