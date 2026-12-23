import { existsSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { serve } from "@hono/node-server";
import { createApp } from "./app.ts";
import { backUpDatabase, backUpDatabaseBeforeMigration } from "./database/backup.ts";
import { listPendingMigrationNames, openDatabase } from "./database/client.ts";
import { requireBackendPort, requireEnvironmentVariable } from "./environment.ts";
import { isTestedNodeVersion, TESTED_NODE_MAJOR } from "./node-version.ts";
import { createSynchronizer } from "./synchronization/synchronizer.ts";

export const BACKEND_HOSTNAME = "127.0.0.1";
const BACKUP_INTERVAL_IN_MILLISECONDS = 24 * 60 * 60 * 1000;
const SYNCHRONIZATION_INTERVAL_IN_MILLISECONDS = 5 * 60 * 1000;

export async function startBackend(): Promise<void> {
  // `node:sqlite`, a release candidate, can change with a major of Node. Another major is not
  // refused: Homebrew chooses the one an installed Hopla runs on, and a refusal would stop it
  // for everyone at the next major.
  if (!isTestedNodeVersion(process.versions.node)) {
    console.warn(
      `Hopla is tested on Node ${TESTED_NODE_MAJOR}, not on Node ${process.versions.node}`,
    );
  }

  const databasePath = requireEnvironmentVariable("HOPLA_DATABASE_PATH");
  const backupFolder = requireEnvironmentVariable("HOPLA_BACKUP_FOLDER");
  const port = requireBackendPort();

  // The copy taken before a migration is the only one that has to succeed: without the backup of
  // the day, the backend still works, and the next one tries again.
  async function runDailyBackup(): Promise<void> {
    try {
      await backUpDatabase(databasePath, backupFolder, new Date());
    } catch (error) {
      console.error("The daily backup failed", error);
    }
  }

  // A migration can only be undone from a copy taken right before it: the backup of the day
  // can be hours older than the database.
  if (existsSync(databasePath)) {
    const [nextMigrationName] = listPendingMigrationNames(databasePath);
    if (nextMigrationName !== undefined) {
      await backUpDatabaseBeforeMigration(databasePath, backupFolder, nextMigrationName);
    }
    await runDailyBackup();
  }
  setInterval(() => void runDailyBackup(), BACKUP_INTERVAL_IN_MILLISECONDS);

  mkdirSync(dirname(databasePath), { recursive: true });
  const database = openDatabase(databasePath);
  const synchronizer = createSynchronizer(database);
  const app = createApp(database, undefined, synchronizer);

  // No request waits for these synchronizations: one that fails is logged and leaves the backend
  // running, and the next one tries again.
  function synchronizeInBackground(): void {
    synchronizer.synchronize().catch((error: unknown) => {
      console.error("The synchronization failed", error);
    });
  }

  synchronizeInBackground();
  setInterval(synchronizeInBackground, SYNCHRONIZATION_INTERVAL_IN_MILLISECONDS);

  serve({ fetch: app.fetch, hostname: BACKEND_HOSTNAME, port }, (info) => {
    console.log(`Hopla backend listening on http://${info.address}:${info.port}`);
  });
}
