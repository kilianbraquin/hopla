import { IconRefresh } from "@tabler/icons-react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { Synchronization } from "@/lib/api";
import { formatElapsedTimeAgo } from "@/lib/format";
import {
  listSynchronizationFailures,
  useIsSynchronizing,
  useSynchronizationMutation,
} from "@/lib/synchronization";
import type { SynchronizedIntegrationId } from "@/lib/synchronized-integrations";
import { m } from "@/paraglide/messages.js";

function SynchronizationTooltip({
  synchronization,
  integrationIds,
}: {
  synchronization: Synchronization | null;
  integrationIds: SynchronizedIntegrationId[];
}) {
  if (synchronization === null) {
    return m.action_synchronize();
  }
  const failures = listSynchronizationFailures(synchronization, integrationIds);
  if (failures.length === 0) {
    return m.synchronization_refresh({ elapsed: formatElapsedTimeAgo(synchronization.finishedAt) });
  }
  return (
    <ul>
      {failures.map(({ integrationId, isFixableInSettings, label }) => (
        <li key={integrationId}>
          {label}
          {isFixableInSettings && ` · ${m.synchronization_check_connection()}`}
        </li>
      ))}
    </ul>
  );
}

export function SynchronizationIconButton({
  synchronization,
  integrationIds,
}: {
  synchronization: Synchronization | null;
  integrationIds: SynchronizedIntegrationId[];
}) {
  const synchronize = useSynchronizationMutation();
  // A synchronization asked for elsewhere, such as the one of a reopened task, turns the button as
  // well.
  const isSynchronizing = useIsSynchronizing();

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          className="text-muted-foreground"
          disabled={isSynchronizing}
          onClick={() => synchronize.mutate()}
        >
          <IconRefresh aria-hidden className={cn(isSynchronizing && "animate-spin")} />
          <span className="sr-only">{m.action_synchronize()}</span>
        </Button>
      </TooltipTrigger>
      <TooltipContent>
        <SynchronizationTooltip synchronization={synchronization} integrationIds={integrationIds} />
      </TooltipContent>
    </Tooltip>
  );
}
