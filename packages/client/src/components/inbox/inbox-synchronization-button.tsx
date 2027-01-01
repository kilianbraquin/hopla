import { IconRefresh } from "@tabler/icons-react";
import { cn } from "cn";
import { FailureList } from "@/components/failure-list";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { Synchronization } from "@/lib/api";
import { formatElapsedTimeAgo } from "@/lib/format";
import { useIsSynchronizing, useSynchronizationMutation } from "@/lib/synchronization";
import { m } from "@/paraglide/messages.js";

function SynchronizationTooltip({
  synchronization,
  failureLabels,
}: {
  synchronization: Synchronization | null;
  failureLabels: string[];
}) {
  if (synchronization === null) {
    return m.action_synchronize();
  }
  if (failureLabels.length === 0) {
    return m.synchronization_refresh({ elapsed: formatElapsedTimeAgo(synchronization.finishedAt) });
  }
  return <FailureList labels={failureLabels} />;
}

export function InboxSynchronizationButton({
  synchronization,
  failureLabels,
}: {
  synchronization: Synchronization | null;
  failureLabels: string[];
}) {
  const synchronize = useSynchronizationMutation();
  // A synchronization asked for elsewhere, such as the one of an integration just enabled, turns the
  // button as well.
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
        <SynchronizationTooltip synchronization={synchronization} failureLabels={failureLabels} />
      </TooltipContent>
    </Tooltip>
  );
}
