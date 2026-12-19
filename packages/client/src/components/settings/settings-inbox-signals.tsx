import type { Settings } from "@/lib/api";
import { ItemFooter } from "@/components/ui/item";
import { Switch } from "@/components/ui/switch";
import { useSettings, useUpdateSettings } from "@/lib/settings";
import { m } from "@/paraglide/messages.js";

type EnabledSignalKinds = Settings["enabledSignalKinds"];
type SignalIntegrationId = keyof EnabledSignalKinds;
type SignalKind = EnabledSignalKinds[SignalIntegrationId][number];

const SIGNAL_KIND_LABELS: Record<SignalKind, string> = {
  status: m.integration_inbox_signal_status(),
  comments: m.integration_inbox_signal_comments(),
  checks: m.integration_inbox_signal_checks(),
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
    <ItemFooter className="flex-col items-stretch gap-2.5 border-t pt-3.5">
      <span className="text-muted-foreground">{m.integration_inbox_signals()}</span>
      {SIGNAL_KINDS_BY_INTEGRATION_ID[integrationId].map((kind) => (
        <label key={kind} className="flex items-center justify-between gap-2">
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
    </ItemFooter>
  );
}

export function InboxSignalsOption({ integrationId }: { integrationId: SignalIntegrationId }) {
  const enabledSignalKinds = useSettings()?.enabledSignalKinds;

  return enabledSignalKinds === undefined ? null : (
    <SignalSwitches integrationId={integrationId} enabledSignalKinds={enabledSignalKinds} />
  );
}
