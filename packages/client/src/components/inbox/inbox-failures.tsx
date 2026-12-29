import { IconAlertTriangle, IconCloudOff } from "@tabler/icons-react";
import { cn } from "cn";
import { Link } from "react-router";
import { useHasInboxLoadFailed, useInbox } from "@/lib/inbox";
import { integrationSettingsUrl } from "@/lib/settings-page";
import { listSynchronizationFailures } from "@/lib/synchronization";
import { useEnabledSynchronizedIntegrationIds } from "@/lib/synchronized-integrations";
import { m } from "@/paraglide/messages.js";

// What could not be read is told, so that an empty inbox is never taken for nothing to handle. A
// service that could not be reached is told quietly, as nothing in the settings fixes it.
export function InboxFailures() {
  const hasInboxLoadFailed = useHasInboxLoadFailed();
  const synchronization = useInbox()?.synchronization ?? null;
  const failures = listSynchronizationFailures(
    synchronization,
    useEnabledSynchronizedIntegrationIds(),
  );

  if (hasInboxLoadFailed) {
    return <p className="text-sm text-destructive">{m.inbox_load_failed()}</p>;
  }
  if (failures.length === 0) {
    return null;
  }

  return (
    <ul className="flex flex-col gap-1 text-sm">
      {failures.map(({ integrationId, isUnreachable, isFixableInSettings, label }) => {
        const Icon = isUnreachable ? IconCloudOff : IconAlertTriangle;
        return (
          <li
            key={integrationId}
            className={cn(
              "flex items-start gap-3",
              isUnreachable ? "text-muted-foreground" : "text-destructive",
            )}
          >
            <span className="flex h-5 shrink-0 items-center [&>svg]:size-4">
              <Icon aria-hidden />
            </span>
            <span className="min-w-0 leading-5">
              {label}
              {isFixableInSettings && (
                <>
                  {" · "}
                  <Link
                    to={integrationSettingsUrl(integrationId)}
                    className="rounded-sm underline underline-offset-2 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  >
                    {m.inbox_integration_check()}
                  </Link>
                </>
              )}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
