import { IconAlertTriangle, IconCloudOff } from "@tabler/icons-react";
import { cn } from "cn";
import { type MouseEvent, useState } from "react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useHasInboxLoadFailed, useInbox } from "@/lib/inbox";
import { integrationSettingsUrl } from "@/lib/settings-page";
import { listSynchronizationFailures } from "@/lib/synchronization";
import { useEnabledSynchronizedIntegrationIds } from "@/lib/synchronized-integrations";
import { m } from "@/paraglide/messages.js";

function FailuresTooltipContent({ labels }: { labels: string[] }) {
  return (
    <TooltipContent>
      <ul>
        {labels.map((label) => (
          <li key={label}>{label}</li>
        ))}
      </ul>
    </TooltipContent>
  );
}

function FailuresFixableInSettings({
  labels,
  settingsUrl,
}: {
  labels: string[];
  settingsUrl: string;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          asChild
          variant="ghost"
          size="icon-sm"
          className="text-destructive hover:text-destructive"
        >
          <Link to={settingsUrl} aria-label={labels.join(", ")}>
            <IconAlertTriangle aria-hidden />
          </Link>
        </Button>
      </TooltipTrigger>
      <FailuresTooltipContent labels={labels} />
    </Tooltip>
  );
}

function FailuresWithoutFix({
  labels,
  areAllUnreachable,
}: {
  labels: string[];
  areAllUnreachable: boolean;
}) {
  const [isTooltipOpen, setIsTooltipOpen] = useState(false);
  const Icon = areAllUnreachable ? IconCloudOff : IconAlertTriangle;

  // Radix closes a tooltip on a click, and a touch screen has no hover to open it.
  function keepTooltipOpenOnClick(clickEvent: MouseEvent) {
    clickEvent.preventDefault();
    setIsTooltipOpen(true);
  }

  return (
    <Tooltip open={isTooltipOpen} onOpenChange={setIsTooltipOpen}>
      <TooltipTrigger asChild onClick={keepTooltipOpenOnClick}>
        {/* Focusable without being a button, so that the keyboard opens its tooltip. */}
        <span
          role="img"
          aria-label={labels.join(", ")}
          tabIndex={0}
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&>svg]:size-4",
            areAllUnreachable ? "text-muted-foreground" : "text-destructive",
          )}
        >
          <Icon aria-hidden />
        </span>
      </TooltipTrigger>
      <FailuresTooltipContent labels={labels} />
    </Tooltip>
  );
}

// What could not be read is told, so that an empty inbox is never taken for nothing to handle. A
// service that could not be reached is told quietly, as nothing in the settings fixes it.
export function InboxFailuresIndicator() {
  const hasInboxLoadFailed = useHasInboxLoadFailed();
  const synchronization = useInbox()?.synchronization ?? null;
  const failures = listSynchronizationFailures(
    synchronization,
    useEnabledSynchronizedIntegrationIds(),
  );
  const failureFixableInSettings = failures.find(({ isFixableInSettings }) => isFixableInSettings);
  const labels = failures.map(({ label }) => label);

  if (hasInboxLoadFailed) {
    return <FailuresWithoutFix labels={[m.inbox_load_failed()]} areAllUnreachable={false} />;
  }
  if (failures.length === 0) {
    return null;
  }
  if (failureFixableInSettings !== undefined) {
    return (
      <FailuresFixableInSettings
        labels={labels}
        settingsUrl={integrationSettingsUrl(failureFixableInSettings.integrationId)}
      />
    );
  }
  return (
    <FailuresWithoutFix
      labels={labels}
      areAllUnreachable={failures.every(({ isUnreachable }) => isUnreachable)}
    />
  );
}
