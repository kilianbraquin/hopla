import { listFollowedLinks } from "../actions/followed-links.ts";
import { getIntegrationConnection } from "../actions/integration-connections.ts";
import { recordLinkEvents } from "../actions/link-events.ts";
import { getSettings, type IntegrationId } from "../actions/settings.ts";
import { replaceTaskSuggestions } from "../actions/task-suggestions.ts";
import type { Database } from "../database/client.ts";
import { SYNCHRONIZED_INTEGRATIONS } from "./synchronized-integrations.ts";

type SynchronizedIntegration = (typeof SYNCHRONIZED_INTEGRATIONS)[number];

type Connection = Awaited<ReturnType<SynchronizedIntegration["connect"]>>;

type ConnectedIntegration = Extract<Connection, { status: "connected" }>;

type IntegrationSynchronizationStatus =
  | "synchronized"
  | Exclude<Connection["status"], "connected">
  | "failed";

// An integration is left out while it is disabled.
export type Synchronization = { finishedAt: Date } & Partial<
  Record<SynchronizedIntegration["integrationId"], IntegrationSynchronizationStatus>
>;

// What fails in a way it does not expect must stop neither the other read of its integration nor
// the other integrations.
async function synchronizeOrReportFailure(
  integrationId: IntegrationId,
  synchronize: () => Promise<IntegrationSynchronizationStatus>,
): Promise<IntegrationSynchronizationStatus> {
  try {
    return await synchronize();
  } catch (error) {
    console.error(`The synchronization with ${integrationId} failed`, error);
    return "failed";
  }
}

async function synchronizeTaskSuggestions(
  database: Database,
  integrationId: IntegrationId,
  { readTaskSuggestions }: ConnectedIntegration,
): Promise<IntegrationSynchronizationStatus> {
  const reading = await readTaskSuggestions();
  if (reading.status !== "found") {
    return reading.status;
  }
  replaceTaskSuggestions(database, { integrationId, suggestions: reading.taskSuggestions });
  return "synchronized";
}

async function synchronizeLinkActivity(
  database: Database,
  integrationId: IntegrationId,
  { readLinkActivity }: ConnectedIntegration,
): Promise<IntegrationSynchronizationStatus> {
  if (readLinkActivity === undefined) {
    return "synchronized";
  }
  const reading = await readLinkActivity(listFollowedLinks(database, { integrationId }));
  if (reading.status !== "found") {
    return reading.status;
  }
  for (const linkReading of reading.linkReadings) {
    recordLinkEvents(database, linkReading);
  }
  return "synchronized";
}

async function synchronizeIntegration(
  database: Database,
  { integrationId, connect }: SynchronizedIntegration,
): Promise<IntegrationSynchronizationStatus> {
  const connection = await connect(getIntegrationConnection(database, { integrationId }));
  if (connection.status !== "connected") {
    return connection.status;
  }

  const statuses = await Promise.all(
    [synchronizeTaskSuggestions, synchronizeLinkActivity].map((synchronize) =>
      synchronizeOrReportFailure(integrationId, () =>
        synchronize(database, integrationId, connection),
      ),
    ),
  );
  return statuses.find((status) => status !== "synchronized") ?? "synchronized";
}

export function createSynchronizer(
  database: Database,
  synchronizedIntegrations: SynchronizedIntegration[] = SYNCHRONIZED_INTEGRATIONS,
) {
  let lastSynchronization: Synchronization | null = null;
  let runningSynchronization: Promise<void> | null = null;
  let nextSynchronization: Promise<void> | null = null;

  async function runSynchronization(): Promise<void> {
    const { enabledIntegrations } = getSettings(database);
    const integrationStatuses = await Promise.all(
      synchronizedIntegrations
        .filter(({ integrationId }) => enabledIntegrations.includes(integrationId))
        .map(async (synchronizedIntegration) => ({
          integrationId: synchronizedIntegration.integrationId,
          status: await synchronizeOrReportFailure(synchronizedIntegration.integrationId, () =>
            synchronizeIntegration(database, synchronizedIntegration),
          ),
        })),
    );

    const synchronization: Synchronization = { finishedAt: new Date() };
    for (const { integrationId, status } of integrationStatuses) {
      synchronization[integrationId] = status;
    }
    lastSynchronization = synchronization;
  }

  function startSynchronization(): Promise<void> {
    nextSynchronization = null;
    runningSynchronization = runSynchronization().finally(() => {
      runningSynchronization = null;
    });
    return runningSynchronization;
  }

  return {
    // The running synchronization read the settings when it started: what changed since is only
    // read by another one, which every request made in the meantime shares.
    synchronize(): Promise<void> {
      if (nextSynchronization !== null) {
        return nextSynchronization;
      }
      if (runningSynchronization === null) {
        return startSynchronization();
      }
      // The failure of the running synchronization is told to those who asked for that one.
      nextSynchronization = runningSynchronization.then(startSynchronization, startSynchronization);
      return nextSynchronization;
    },
    getLastSynchronization(): Synchronization | null {
      return lastSynchronization;
    },
  };
}

export type Synchronizer = ReturnType<typeof createSynchronizer>;
