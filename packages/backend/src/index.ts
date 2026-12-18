import { existsSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { serve } from "@hono/node-server";
import { createApp } from "./app.ts";
import { backUpDatabase, backUpDatabaseBeforeMigration } from "./database/backup.ts";
import { listPendingMigrationNames, openDatabase } from "./database/client.ts";
import { createSynchronizer } from "./synchronization/synchronizer.ts";

const HOSTNAME = "127.0.0.1";
const BACKUP_INTERVAL_IN_MILLISECONDS = 24 * 60 * 60 * 1000;
const SYNCHRONIZATION_INTERVAL_IN_MILLISECONDS = 5 * 60 * 1000;

function requireEnvironmentVariable(name: string): string {
  const value = process.env[name];
  if (value === undefined || value === "") {
    throw new Error(`${name} is not set`);
  }
  return value;
}

const databasePath = requireEnvironmentVariable("HOPLA_DATABASE_PATH");
const backupFolder = requireEnvironmentVariable("HOPLA_BACKUP_FOLDER");
const port = Number(requireEnvironmentVariable("HOPLA_PORT"));
if (!Number.isInteger(port)) {
  throw new Error("HOPLA_PORT is not an integer");
}

// A migration can only be undone from a copy taken right before it: the backup of the day
// can be hours older than the database.
if (existsSync(databasePath)) {
  const [nextMigrationName] = listPendingMigrationNames(databasePath);
  if (nextMigrationName !== undefined) {
    await backUpDatabaseBeforeMigration(databasePath, backupFolder, nextMigrationName);
  }
  await backUpDatabase(databasePath, backupFolder, new Date());
}
setInterval(
  () => void backUpDatabase(databasePath, backupFolder, new Date()),
  BACKUP_INTERVAL_IN_MILLISECONDS,
);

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

serve({ fetch: app.fetch, hostname: HOSTNAME, port }, (info) => {
  console.log(`Hopla backend listening on http://${info.address}:${info.port}`);
});
