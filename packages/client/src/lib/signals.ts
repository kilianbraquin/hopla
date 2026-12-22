import { IconMessageCircle } from "@tabler/icons-react";
import type { Signal } from "@/lib/api";
import { describeGithubChecks } from "@/lib/github-pull-requests";
import {
  type LinkStatusOf,
  type SignalDescription,
  SYNCHRONIZED_INTEGRATIONS,
  type SynchronizedIntegrationId,
} from "@/lib/synchronized-integrations";

function describeStatusSignal<Id extends SynchronizedIntegrationId>(
  status: LinkStatusOf<Id> & { service: Id },
): SignalDescription {
  return SYNCHRONIZED_INTEGRATIONS[status.service].describeStatusSignal(status);
}

// The label of a signal tells what is new, where the one of a status names the state of its link.
export function describeSignal(signal: Signal): SignalDescription {
  switch (signal.kind) {
    case "status":
      return describeStatusSignal(signal.value);
    case "comments":
      return {
        label: SYNCHRONIZED_INTEGRATIONS[signal.value.service].commentsSignalLabel,
        className: "text-muted-foreground",
        Icon: IconMessageCircle,
      };
    case "checks":
      return describeGithubChecks(signal.value.state);
  }
}
