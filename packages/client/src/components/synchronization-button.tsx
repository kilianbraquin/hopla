import { IconRefresh } from "@tabler/icons-react";
import { cn } from "cn";
import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { Synchronization } from "@/lib/api";
import { formatElapsedTimeAgo } from "@/lib/format";
import { useIsSynchronizing, useSynchronizationMutation } from "@/lib/synchronization";
import { m } from "@/paraglide/messages.js";

function SynchronizationTooltipButton({
  tooltip,
  size,
  className,
  children,
}: { tooltip: string } & Pick<ComponentProps<typeof Button>, "size" | "className" | "children">) {
  const synchronize = useSynchronizationMutation();
  // A synchronization asked for elsewhere, such as the one the inbox asks for on its own, turns
  // the button as well.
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

export function SynchronizationIconButton({
  synchronization,
}: {
  synchronization: Synchronization | null;
}) {
  const tooltip =
    synchronization === null
      ? m.action_synchronize()
      : m.synchronization_refresh({ elapsed: formatElapsedTimeAgo(synchronization.finishedAt) });
  return <SynchronizationTooltipButton tooltip={tooltip} size="icon-sm" />;
}
