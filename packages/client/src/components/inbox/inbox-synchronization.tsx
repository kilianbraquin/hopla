import { IconAlertTriangle, IconCloudOff, IconRefresh } from "@tabler/icons-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { cn } from "cn";
import { useEffect } from "react";
import { toast } from "sonner";
import { InboxSettingsLink } from "@/components/inbox/inbox-settings-link";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { synchronizeInbox, type Synchronization } from "@/lib/api";
import { formatElapsedTimeAgo } from "@/lib/format";
import { LINK_SERVICES } from "@/lib/link-services";
import { integrationSettingsUrl } from "@/lib/settings-page";
import { m } from "@/paraglide/messages.js";

const SYNCHRONIZED_SERVICES = ["jira", "github"] as const;

export function InboxSynchronizationButton({
  synchronization,
}: {
  synchronization: Synchronization | null;
}) {
  const queryClient = useQueryClient();
  const synchronize = useMutation({
    mutationFn: synchronizeInbox,
    // A synchronization reads Jira and GitHub again: what was read from them before is stale too.
    onSuccess: () => queryClient.invalidateQueries(),
    onError: () => toast.error(m.inbox_synchronize_failed()),
  });

  // A machine that wakes up synchronizes before its network is back: the page asks once for
  // another synchronization when it finds a service that could not be reached.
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
          // Its label ends where the actions of the sections do.
          className="-mr-1.5 text-muted-foreground tabular-nums"
          disabled={synchronize.isPending}
          onClick={() => synchronize.mutate()}
        >
          <IconRefresh aria-hidden className={cn(synchronize.isPending && "animate-spin")} />
          <span className="sr-only">{m.inbox_synchronize()}</span>
          {synchronization !== null && formatElapsedTimeAgo(synchronization.finishedAt)}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{m.inbox_synchronize()}</TooltipContent>
    </Tooltip>
  );
}

// An integration that could not be read is told, so that an empty inbox is never taken for
// nothing to handle. A service that could not be reached is told quietly, as nothing in the
// settings fixes it.
export function InboxSynchronizationFailures({
  synchronization,
}: {
  synchronization: Synchronization | null;
}) {
  const failedServices = SYNCHRONIZED_SERVICES.filter((service) => {
    const status = synchronization?.[service];
    return status !== undefined && status !== "synchronized";
  });

  if (failedServices.length === 0) {
    return null;
  }

  return (
    <ul className="mb-6 flex flex-col gap-1 text-sm">
      {failedServices.map((service) =>
        synchronization?.[service] === "unreachable" ? (
          <li key={service} className="flex items-start gap-3 text-muted-foreground">
            <span className="flex h-5 shrink-0 items-center [&>svg]:size-4">
              <IconCloudOff aria-hidden />
            </span>
            <span className="min-w-0 leading-5">
              {m.inbox_integration_unreachable({ name: LINK_SERVICES[service].name })}
            </span>
          </li>
        ) : (
          <li
            key={service}
            className="-mx-2 flex items-start gap-3 rounded-md bg-destructive/10 px-2 py-1.5 text-destructive"
          >
            <span className="flex h-5 shrink-0 items-center [&>svg]:size-4">
              <IconAlertTriangle aria-hidden />
            </span>
            <span className="min-w-0 leading-5">
              {m.inbox_integration_not_synchronized({ name: LINK_SERVICES[service].name })}
              {" · "}
              <InboxSettingsLink to={integrationSettingsUrl(service)}>
                {m.inbox_integration_check()}
              </InboxSettingsLink>
            </span>
          </li>
        ),
      )}
    </ul>
  );
}
