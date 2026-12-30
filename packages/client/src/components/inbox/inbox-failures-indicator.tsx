import { IconAlertTriangle, IconCloudOff } from "@tabler/icons-react";
import { cn } from "cn";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useHasInboxLoadFailed, useInbox } from "@/lib/inbox";
import { integrationSettingsUrl } from "@/lib/settings-page";
import { listSynchronizationFailures } from "@/lib/synchronization";
import { useEnabledSynchronizedIntegrationIds } from "@/lib/synchronized-integrations";
import { m } from "@/paraglide/messages.js";

// What could not be read is told, so that an empty inbox is never taken for nothing to handle. A
// service that could not be reached is told quietly, as nothing in the settings fixes it.
export function InboxFailuresIndicator() {
  const hasInboxLoadFailed = useHasInboxLoadFailed();
  const synchronization = useInbox()?.synchronization ?? null;
  const failures = listSynchronizationFailures(
    synchronization,
    useEnabledSynchronizedIntegrationIds(),
  );
  const labels = hasInboxLoadFailed ? [m.inbox_load_failed()] : failures.map(({ label }) => label);

  if (labels.length === 0) {
    return null;
  }

  const areAllUnreachable =
    failures.length > 0 && failures.every(({ isUnreachable }) => isUnreachable);
  const failureFixableInSettings = failures.find(({ isFixableInSettings }) => isFixableInSettings);
  const accessibleName = labels.join(", ");
  const Icon = areAllUnreachable ? IconCloudOff : IconAlertTriangle;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        {failureFixableInSettings === undefined ? (
          // Focusable without being a button, so that the keyboard opens its tooltip.
          <span
            role="img"
            aria-label={accessibleName}
            tabIndex={0}
            className={cn(
              "flex size-8 shrink-0 items-center justify-center rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&>svg]:size-4",
              areAllUnreachable ? "text-muted-foreground" : "text-destructive",
            )}
          >
            <Icon aria-hidden />
          </span>
        ) : (
          <Button
            asChild
            variant="ghost"
            size="icon-sm"
            className="text-destructive hover:text-destructive"
          >
            <Link
              to={integrationSettingsUrl(failureFixableInSettings.integrationId)}
              aria-label={accessibleName}
            >
              <Icon aria-hidden />
            </Link>
          </Button>
        )}
      </TooltipTrigger>
      <TooltipContent>
        <ul>
          {labels.map((label) => (
            <li key={label}>{label}</li>
          ))}
        </ul>
      </TooltipContent>
    </Tooltip>
  );
}
