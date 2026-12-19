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

export function InboxSignalsOption({ integrationId }: { integrationId: SignalIntegrationId }) {
  const enabledSignalKinds = useSettings()?.enabledSignalKinds;
  const updateSettings = useUpdateSettings();

  if (enabledSignalKinds === undefined) {
    return null;
  }
  const enabledKinds = enabledSignalKinds[integrationId];

  const toggleKind = (kind: SignalKind, isNowEnabled: boolean): void => {
    updateSettings.mutate({
      enabledSignalKinds: {
        ...enabledSignalKinds,
        [integrationId]: isNowEnabled
          ? [...enabledKinds, kind]
          : enabledKinds.filter((enabledKind) => enabledKind !== kind),
      },
    });
  };

  return (
    <ItemFooter className="flex-col items-stretch gap-2.5 border-t pt-3.5">
      <span className="text-muted-foreground">{m.integration_inbox_signals()}</span>
      {SIGNAL_KINDS.map(({ kind, label }) => (
        <label key={kind} className="flex items-center justify-between gap-2">
          {label}
          <Switch
            checked={enabledKinds.includes(kind)}
            onCheckedChange={(isNowEnabled) => toggleKind(kind, isNowEnabled)}
          />
        </label>
      ))}
    </ItemFooter>
  );
}
