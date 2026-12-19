import type { Settings } from "@/lib/api";
import { ItemFooter } from "@/components/ui/item";
import { Switch } from "@/components/ui/switch";
import { useSettings, useUpdateSettings } from "@/lib/settings";
import { m } from "@/paraglide/messages.js";

type SignalIntegrationId = keyof Settings["enabledSignalKinds"];
type SignalKind = Settings["enabledSignalKinds"][SignalIntegrationId][number];

const SIGNAL_KINDS: { kind: SignalKind; label: string }[] = [
  { kind: "status", label: m.integration_inbox_signal_status() },
  { kind: "comments", label: m.integration_inbox_signal_comments() },
];

function SignalSwitches({
  integrationId,
  enabledSignalKinds,
}: {
  integrationId: SignalIntegrationId;
  enabledSignalKinds: Settings["enabledSignalKinds"];
}) {
  const updateSettings = useUpdateSettings();
  const enabledKinds = enabledSignalKinds[integrationId];

  function saveEnabledKinds(kinds: SignalKind[]) {
    updateSettings.mutate({
      enabledSignalKinds: { ...enabledSignalKinds, [integrationId]: kinds },
    });
  }

  return (
    <ItemFooter className="flex-col items-stretch gap-2.5 border-t pt-3.5">
      <span className="text-muted-foreground">{m.integration_inbox_signals()}</span>
      {SIGNAL_KINDS.map(({ kind, label }) => (
        <label key={kind} className="flex items-center justify-between gap-2">
          {label}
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
