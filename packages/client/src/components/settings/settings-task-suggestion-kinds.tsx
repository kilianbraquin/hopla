import { IntegrationSwitchRow } from "@/components/settings/settings-integration";
import { SettingsSection, SettingsSurface } from "@/components/settings/settings-surface";
import type { Settings } from "@/lib/api";
import { useSettings, useUpdateSettings } from "@/lib/settings";
import {
  SYNCHRONIZED_INTEGRATIONS,
  type SynchronizedIntegrationId,
} from "@/lib/synchronized-integrations";
import { toggleValue } from "@/lib/toggle-value";
import { m } from "@/paraglide/messages.js";

type TaskSuggestionKind = Settings["enabledTaskSuggestionKinds"][SynchronizedIntegrationId][number];

export function TaskSuggestionKindsSection({
  integrationId,
}: {
  integrationId: SynchronizedIntegrationId;
}) {
  const enabledTaskSuggestionKinds = useSettings()?.enabledTaskSuggestionKinds;
  const updateSettings = useUpdateSettings();

  if (enabledTaskSuggestionKinds === undefined) {
    return null;
  }
  const enabledKinds: TaskSuggestionKind[] = enabledTaskSuggestionKinds[integrationId];

  return (
    <SettingsSection
      title={m.inbox_task_suggestions()}
      description={m.integration_task_suggestions_description()}
    >
      <SettingsSurface>
        {SYNCHRONIZED_INTEGRATIONS[integrationId].taskSuggestionKinds.map(({ kind, label }) => (
          <IntegrationSwitchRow
            key={kind}
            integrationId={integrationId}
            label={label}
            checked={enabledKinds.includes(kind)}
            onCheckedChange={() =>
              updateSettings.mutate({
                enabledTaskSuggestionKinds: {
                  ...enabledTaskSuggestionKinds,
                  [integrationId]: toggleValue(enabledKinds, kind),
                },
              })
            }
          />
        ))}
      </SettingsSurface>
    </SettingsSection>
  );
}
