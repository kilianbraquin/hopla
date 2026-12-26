import { IconRefresh } from "@tabler/icons-react";
import { cn } from "cn";
import type { ComponentProps, ReactNode } from "react";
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

function SynchronizationTooltipButton({
  tooltip,
  size,
  className,
  children,
}: { tooltip: ReactNode } & Pick<
  ComponentProps<typeof Button>,
  "size" | "className" | "children"
>) {
  const synchronize = useSynchronizationMutation();
  // A synchronization asked for elsewhere, such as the one of a reopened task, turns the button as
  // well.
  const isSynchronizing = useIsSynchronizing();

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size={size}
          className={cn("text-muted-foreground", className)}
          disabled={isSynchronizing}
          onClick={() => synchronize.mutate()}
        >
          <IconRefresh aria-hidden className={cn(isSynchronizing && "animate-spin")} />
          <span className="sr-only">{m.action_synchronize()}</span>
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{tooltip}</TooltipContent>
    </Tooltip>
  );
}

export function SynchronizationButton({
  synchronization,
  className,
}: {
  synchronization: Synchronization | null;
  className?: string;
}) {
  return (
    <SynchronizationTooltipButton
      tooltip={m.action_synchronize()}
      size={synchronization === null ? "icon-sm" : "sm"}
      className={cn("tabular-nums", className)}
    >
      {synchronization !== null && formatElapsedTimeAgo(synchronization.finishedAt)}
    </SynchronizationTooltipButton>
  );
}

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
  return (
    <SynchronizationTooltipButton
      tooltip={
        <SynchronizationTooltip synchronization={synchronization} integrationIds={integrationIds} />
      }
      size="icon-sm"
    />
  );
}
