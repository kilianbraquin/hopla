import type { IntegrationId } from "../actions/settings.ts";

type SynchronizationReading<FailureStatus extends string> =
  | { status: "found"; taskSuggestions: { url: string; title: string }[] }
  | { status: FailureStatus };

export type SynchronizedIntegration<Id extends IntegrationId, FailureStatus extends string> = {
  integrationId: Id;
  // The stored connection is the value the integration stored as its connection, or undefined
  // without one.
  read: (storedConnection: unknown) => Promise<SynchronizationReading<FailureStatus>>;
};
