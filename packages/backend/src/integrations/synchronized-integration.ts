import type { LinkObservation, listActiveTaskLinks } from "../actions/link-observations.ts";
import type { IntegrationId } from "../actions/settings.ts";

type ActiveTaskLink = ReturnType<typeof listActiveTaskLinks>[number];

type SynchronizationReading<FailureStatus extends string> =
  | {
      status: "found";
      // A link the integration does not recognize, or cannot see, is left out.
      linkObservations: LinkObservation[];
      taskSuggestions: { url: string; title: string }[];
    }
  | { status: FailureStatus };

export type SynchronizedIntegration<Id extends IntegrationId, FailureStatus extends string> = {
  integrationId: Id;
  // The stored connection is the value the integration stored as its connection, or undefined
  // without one.
  read: (
    activeTaskLinks: ActiveTaskLink[],
    storedConnection: unknown,
  ) => Promise<SynchronizationReading<FailureStatus>>;
};
