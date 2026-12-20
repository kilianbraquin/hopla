import { IconRefresh } from "@tabler/icons-react";
import { useIsMutating, useMutation, useQueryClient } from "@tanstack/react-query";
import { cn } from "cn";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { synchronizeInbox, type Synchronization } from "@/lib/api";
import { formatElapsedTimeAgo } from "@/lib/format";
import { m } from "@/paraglide/messages.js";

const SYNCHRONIZATION_MUTATION_KEY = ["synchronization"];

export function useSynchronizationMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: SYNCHRONIZATION_MUTATION_KEY,
    mutationFn: synchronizeInbox,
    // A synchronization reads Jira and GitHub again: what was read from them before is stale too.
    onSuccess: () => queryClient.invalidateQueries(),
    onError: () => toast.error(m.inbox_synchronize_failed()),
  });
}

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
  const isSynchronizing = useIsMutating({ mutationKey: SYNCHRONIZATION_MUTATION_KEY }) > 0;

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
          <span className="sr-only">{m.inbox_synchronize()}</span>
          {synchronization !== null && formatElapsedTimeAgo(synchronization.finishedAt)}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{m.inbox_synchronize()}</TooltipContent>
    </Tooltip>
  );
}
