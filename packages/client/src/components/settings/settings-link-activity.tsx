import {
  SettingsSection,
  SettingsSurface,
  SettingsSwitchRow,
} from "@/components/settings/settings-surface";
import type { Settings } from "@/lib/api";
import { useSettings, useUpdateSettings } from "@/lib/settings";
import { toggleValue } from "@/lib/toggle-value";
import { m } from "@/paraglide/messages.js";

type LinkActivityIntegrationId = keyof Settings["enabledLinkActivity"];
type LinkActivityKind<Id extends LinkActivityIntegrationId> =
  Settings["enabledLinkActivity"][Id][number];

export function LinkActivitySection<Id extends LinkActivityIntegrationId>({
  integrationId,
  activityLabels,
}: {
  integrationId: Id;
  activityLabels: { activity: LinkActivityKind<Id>; label: string }[];
}) {
  const settings = useSettings();
  const updateSettings = useUpdateSettings();

  if (settings === undefined) {
    return null;
  }
  const { enabledLinkActivity, isBotActivityEnabled } = settings;
  const enabledActivities: LinkActivityKind<Id>[] = enabledLinkActivity[integrationId];

  return (
    <SettingsSection
      title={m.integration_link_activity()}
      description={m.integration_link_activity_description()}
    >
      <SettingsSurface>
        {activityLabels.map(({ activity, label }) => (
          <SettingsSwitchRow
            key={activity}
            label={label}
            checked={enabledActivities.includes(activity)}
            onCheckedChange={() =>
              updateSettings.mutate({
                enabledLinkActivity: {
                  ...enabledLinkActivity,
                  [integrationId]: toggleValue(enabledActivities, activity),
                },
              })
            }
          />
        ))}
        <SettingsSwitchRow
          label={m.integration_link_activity_bots()}
          checked={isBotActivityEnabled[integrationId]}
          onCheckedChange={() =>
            updateSettings.mutate({
              isBotActivityEnabled: {
                ...isBotActivityEnabled,
                [integrationId]: !isBotActivityEnabled[integrationId],
              },
            })
          }
        />
      </SettingsSurface>
    </SettingsSection>
  );
}
