import { existsSync, mkdirSync, readdirSync, renameSync, rmSync } from "node:fs";
import { join } from "node:path";
import { backup, DatabaseSync } from "node:sqlite";
import { BUSY_TIMEOUT_IN_MILLISECONDS } from "./client.ts";

const BACKUP_FILE_PATTERN = /^hopla-\d{4}-\d{2}-\d{2}\.db$/;
const KEPT_BACKUPS = 30;
const BACKUP_IN_PROGRESS_NAME = "hopla-backup-in-progress.db";

function backupFileName(day: Date): string {
  const year = day.getFullYear();
  const month = String(day.getMonth() + 1).padStart(2, "0");
  const dayOfMonth = String(day.getDate()).padStart(2, "0");
  return `hopla-${year}-${month}-${dayOfMonth}.db`;
}

async function copyDatabase(
  databasePath: string,
  backupFolder: string,
  backupName: string,
): Promise<void> {
  // A backup only gets its name once it is whole: an interrupted one would otherwise pass
  // for the backup it was meant to be.
  const backupInProgressPath = join(backupFolder, BACKUP_IN_PROGRESS_NAME);
  mkdirSync(backupFolder, { recursive: true });
  rmSync(backupInProgressPath, { force: true });
  rmSync(`${backupInProgressPath}-journal`, { force: true });

  const source = new DatabaseSync(databasePath, {
    readOnly: true,
    timeout: BUSY_TIMEOUT_IN_MILLISECONDS,
  });
  try {
    await backup(source, backupInProgressPath);
  } finally {
    source.close();
  }
  renameSync(backupInProgressPath, join(backupFolder, backupName));
}

/** @internal */
export async function backUpDatabase(
  databasePath: string,
  backupFolder: string,
  now: Date,
): Promise<void> {
  const backupName = backupFileName(now);
  if (existsSync(join(backupFolder, backupName))) {
    return;
  }

  await copyDatabase(databasePath, backupFolder, backupName);

  const backupNames = readdirSync(backupFolder)
    .filter((name) => BACKUP_FILE_PATTERN.test(name))
    .toSorted();
  for (const name of backupNames.slice(0, -KEPT_BACKUPS)) {
    rmSync(join(backupFolder, name));
  }
}

// Only the copy taken before a migration has to succeed: without the backup of the day, the
// backend still works, and the next one tries again.
export async function runDailyBackup(
  databasePath: string,
  backupFolder: string,
  now: Date,
): Promise<void> {
  try {
    await backUpDatabase(databasePath, backupFolder, now);
  } catch (error) {
    console.error("The daily backup failed", error);
  }
}

export async function backUpDatabaseBeforeMigration(
  databasePath: string,
  backupFolder: string,
  migrationName: string,
): Promise<void> {
  await copyDatabase(databasePath, backupFolder, `hopla-before-${migrationName}.db`);
}
