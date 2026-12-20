import { IconRefresh } from "@tabler/icons-react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { Synchronization } from "@/lib/api";
import { formatElapsedTimeAgo } from "@/lib/format";
import { useIsSynchronizing, useSynchronizationMutation } from "@/lib/synchronization";
import { m } from "@/paraglide/messages.js";

export function SynchronizationButton({
  synchronization,
  className,
}: {
  synchronization: Synchronization | null;
  className?: string;
}) {
  const synchronize = useSynchronizationMutation();
  // A synchronization asked for elsewhere, such as the one the inbox asks for on its own, turns
  // the button as well.
  const isSynchronizing = useIsSynchronizing();

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size={synchronization === null ? "icon-sm" : "sm"}
          className={cn("text-muted-foreground tabular-nums", className)}
          disabled={isSynchronizing}
          onClick={() => synchronize.mutate()}
        >
          <IconRefresh aria-hidden className={cn(isSynchronizing && "animate-spin")} />
          <span className="sr-only">{m.action_synchronize()}</span>
          {synchronization !== null && formatElapsedTimeAgo(synchronization.finishedAt)}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{m.action_synchronize()}</TooltipContent>
    </Tooltip>
  );
}
