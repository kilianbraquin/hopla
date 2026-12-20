import { IconRefresh } from "@tabler/icons-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { cn } from "cn";
import { useEffect } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { synchronizeInbox, type Synchronization } from "@/lib/api";
import { formatElapsedTimeAgo } from "@/lib/format";
import { m } from "@/paraglide/messages.js";

export const SYNCHRONIZED_SERVICES = ["jira", "github"] as const;

export function SynchronizationButton({
  synchronization,
  className,
}: {
  synchronization: Synchronization | null;
  className?: string;
}) {
  const queryClient = useQueryClient();
  const synchronize = useMutation({
    mutationFn: synchronizeInbox,
    // A synchronization reads Jira and GitHub again: what was read from them before is stale too.
    onSuccess: () => queryClient.invalidateQueries(),
    onError: () => toast.error(m.synchronization_failed()),
  });

  // A machine that wakes up synchronizes before its network is back: the button asks once for
  // another synchronization when it finds a service that could not be reached. The backend runs
  // one synchronization for the buttons that ask at the same time.
  const hasUnreachableService = SYNCHRONIZED_SERVICES.some(
    (service) => synchronization?.[service] === "unreachable",
  );
  const { mutate } = synchronize;
  useEffect(() => {
    if (hasUnreachableService) {
      mutate();
    }
  }, [hasUnreachableService, mutate]);

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size={synchronization === null ? "icon-sm" : "sm"}
          className={cn("text-muted-foreground tabular-nums", className)}
          disabled={synchronize.isPending}
          onClick={() => synchronize.mutate()}
        >
          <IconRefresh aria-hidden className={cn(synchronize.isPending && "animate-spin")} />
          <span className="sr-only">{m.action_synchronize()}</span>
          {synchronization !== null && formatElapsedTimeAgo(synchronization.finishedAt)}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{m.action_synchronize()}</TooltipContent>
    </Tooltip>
  );
}
