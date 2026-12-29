import { IconAlertTriangle, IconCloudOff } from "@tabler/icons-react";
import { cn } from "cn";
import { InboxSettingsLink } from "@/components/inbox/inbox-settings-link";
import type { Synchronization } from "@/lib/api";
import { integrationSettingsUrl } from "@/lib/settings-page";
import { listSynchronizationFailures } from "@/lib/synchronization";
import { useEnabledSynchronizedIntegrationIds } from "@/lib/synchronized-integrations";
import { m } from "@/paraglide/messages.js";

// An integration that could not be read is told, so that an empty inbox is never taken for
// nothing to handle. A service that could not be reached is told quietly, as nothing in the
// settings fixes it.
export function InboxSynchronizationFailures({
  synchronization,
  className,
}: {
  synchronization: Synchronization | null;
  className?: string;
}) {
  const failures = listSynchronizationFailures(
    synchronization,
    useEnabledSynchronizedIntegrationIds(),
  );

  if (failures.length === 0) {
    return null;
  }

  return (
    <ul className={cn("flex flex-col gap-1 text-sm", className)}>
      {failures.map(({ integrationId, isUnreachable, isFixableInSettings, label }) =>
        isUnreachable ? (
          <li key={integrationId} className="flex items-start gap-3 text-muted-foreground">
            <span className="flex h-5 shrink-0 items-center [&>svg]:size-4">
              <IconCloudOff aria-hidden />
            </span>
            <span className="min-w-0 leading-5">{label}</span>
          </li>
        ) : (
          <li
            key={integrationId}
            className="-mx-2 flex items-start gap-3 rounded-md bg-destructive/10 px-2 py-1.5 text-destructive"
          >
            <span className="flex h-5 shrink-0 items-center [&>svg]:size-4">
              <IconAlertTriangle aria-hidden />
            </span>
            <span className="min-w-0 leading-5">
              {label}
              {isFixableInSettings && (
                <>
                  {" · "}
                  <InboxSettingsLink to={integrationSettingsUrl(integrationId)}>
                    {m.inbox_integration_check()}
                  </InboxSettingsLink>
                </>
              )}
            </span>
          </li>
        ),
      )}
    </ul>
  );
}
