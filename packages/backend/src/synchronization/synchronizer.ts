import { getIntegrationConnection } from "../actions/integration-connections.ts";
import { listActiveTaskLinks, recordLinkObservations } from "../actions/link-observations.ts";
import { getSettings } from "../actions/settings.ts";
import { replaceTaskSuggestions } from "../actions/task-suggestions.ts";
import type { Database } from "../database/client.ts";
import { SYNCHRONIZED_INTEGRATIONS } from "./synchronized-integrations.ts";

type ActiveTaskLink = ReturnType<typeof listActiveTaskLinks>[number];

type SynchronizedIntegration = (typeof SYNCHRONIZED_INTEGRATIONS)[number];

type ReadingFailureStatus = Exclude<
  Awaited<ReturnType<SynchronizedIntegration["read"]>>["status"],
  "found"
>;

type IntegrationSynchronizationStatus = "synchronized" | ReadingFailureStatus | "failed";

// An integration is left out while it is disabled.
export type Synchronization = { finishedAt: Date } & Partial<
  Record<SynchronizedIntegration["integrationId"], IntegrationSynchronizationStatus>
>;

async function synchronizeIntegration(
  database: Database,
  { integrationId, read }: SynchronizedIntegration,
  activeTaskLinks: ActiveTaskLink[],
): Promise<IntegrationSynchronizationStatus> {
  const reading = await read(
    activeTaskLinks,
    getIntegrationConnection(database, { integrationId }),
  );
  if (reading.status !== "found") {
    return reading.status;
  }

  recordLinkObservations(database, { observations: reading.linkObservations });
  replaceTaskSuggestions(database, { integrationId, suggestions: reading.taskSuggestions });
  return "synchronized";
}

// A reading that fails in a way it does not expect must not stop the other integrations.
async function synchronizeIntegrationOrReportFailure(
  database: Database,
  synchronizedIntegration: SynchronizedIntegration,
  activeTaskLinks: ActiveTaskLink[],
): Promise<IntegrationSynchronizationStatus> {
  try {
    return await synchronizeIntegration(database, synchronizedIntegration, activeTaskLinks);
  } catch (error) {
    console.error(
      `The synchronization with ${synchronizedIntegration.integrationId} failed`,
      error,
    );
    return "failed";
  }
}

export function createSynchronizer(
  database: Database,
  synchronizedIntegrations: SynchronizedIntegration[] = SYNCHRONIZED_INTEGRATIONS,
) {
  let lastSynchronization: Synchronization | null = null;
  let runningSynchronization: Promise<void> | null = null;

  async function runSynchronization(): Promise<void> {
    const { enabledIntegrations } = getSettings(database);
    const activeTaskLinks = listActiveTaskLinks(database);
    const integrationStatuses = await Promise.all(
      synchronizedIntegrations
        .filter(({ integrationId }) => enabledIntegrations.includes(integrationId))
        .map(async (synchronizedIntegration) => ({
          integrationId: synchronizedIntegration.integrationId,
          status: await synchronizeIntegrationOrReportFailure(
            database,
            synchronizedIntegration,
            activeTaskLinks,
          ),
        })),
    );

    const synchronization: Synchronization = { finishedAt: new Date() };
    for (const { integrationId, status } of integrationStatuses) {
      synchronization[integrationId] = status;
    }
    lastSynchronization = synchronization;
  }

  return {
    // A synchronization asked for while another one runs waits for that one.
    synchronize(): Promise<void> {
      runningSynchronization ??= runSynchronization().finally(() => {
        runningSynchronization = null;
      });
      return runningSynchronization;
    },
    getLastSynchronization(): Synchronization | null {
      return lastSynchronization;
    },
  };
}

export type Synchronizer = ReturnType<typeof createSynchronizer>;
