import type { listFollowedLinks } from "../actions/followed-links.ts";
import type { LinkReading } from "../actions/link-events.ts";
import type { IntegrationId } from "../actions/settings.ts";

type FollowedLink = ReturnType<typeof listFollowedLinks>[number];

// What an integration reads once it holds what its tool asks for (an address, a token): the failure of
// one read leaves the other.
type SynchronizationReads<FailureStatus extends string> = {
  readTaskSuggestions: () => Promise<
    | { status: "found"; taskSuggestions: { url: string; title: string }[] }
    | { status: FailureStatus }
  >;
  // Missing when the integration reads no activity. A followed link that it cannot read is left out.
  readLinkActivity?: (
    followedLinks: FollowedLink[],
  ) => Promise<{ status: "found"; linkReadings: LinkReading[] } | { status: FailureStatus }>;
};

export type SynchronizedIntegration<Id extends IntegrationId, FailureStatus extends string> = {
  integrationId: Id;
  // The stored connection is the value the integration stored as its connection, or undefined
  // without one.
  connect: (
    storedConnection: unknown,
  ) => Promise<
    ({ status: "connected" } & SynchronizationReads<FailureStatus>) | { status: FailureStatus }
  >;
};
