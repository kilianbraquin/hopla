import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createTask } from "../src/actions/tasks.ts";
import {
  backUpDatabase,
  backUpDatabaseBeforeMigration,
  runDailyBackup,
} from "../src/database/backup.ts";
import { listPendingMigrationNames, type Database } from "../src/database/client.ts";
import { openTestDatabase } from "./test-database.ts";

const ACTOR_ID = "agent-00000001";
const MIGRATIONS_FOLDER = fileURLToPath(new URL("../drizzle", import.meta.url));

let folder: string;
let databasePath: string;
let backupFolder: string;
let database: Database;

function countTasks(path: string): number {
  const backup = new DatabaseSync(path, { readOnly: true });
  try {
    return backup.prepare("select title from tasks").all().length;
  } finally {
    backup.close();
  }
}

// SQLite only writes to the file before the end of a transaction once its cache is full, and a
// crash then leaves a journal to roll back.
function copyDatabaseDuringWrite(path: string): void {
  database.$client.exec(`
    pragma cache_size = 1;
    begin;
    delete from tasks;
    create table filler as select zeroblob(1000000) as content;
  `);
  copyFileSync(databasePath, path);
  copyFileSync(`${databasePath}-journal`, `${path}-journal`);
  database.$client.exec("rollback");
}

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), "hopla-backup-"));
  databasePath = join(folder, "hopla.db");
  backupFolder = join(folder, "backups");
  database = openTestDatabase(databasePath);
  createTask(database, { actorId: ACTOR_ID, title: "Ship the feature" });
});

afterEach(() => {
  database.$client.close();
  rmSync(folder, { recursive: true });
});

test("a backup is a copy of the database named after the day", async () => {
  await backUpDatabase(databasePath, backupFolder, new Date(2026, 10, 11, 9, 30));

  expect(readdirSync(backupFolder)).toEqual(["hopla-2026-11-11.db"]);
  expect(countTasks(join(backupFolder, "hopla-2026-11-11.db"))).toBe(1);
});

test("a backup that starts during a write waits for it rather than failing", async () => {
  database.$client.exec("begin exclusive");
  const backup = backUpDatabase(databasePath, backupFolder, new Date(2026, 10, 11, 9, 30));
  await new Promise((resolve) => setTimeout(resolve, 50));
  database.$client.exec("commit");

  await backup;

  expect(countTasks(join(backupFolder, "hopla-2026-11-11.db"))).toBe(1);
});

test("a second backup on the same day keeps the first one", async () => {
  await backUpDatabase(databasePath, backupFolder, new Date(2026, 10, 11, 9, 30));
  createTask(database, { actorId: ACTOR_ID, title: "Write the report" });

  await backUpDatabase(databasePath, backupFolder, new Date(2026, 10, 11, 18, 0));

  expect(readdirSync(backupFolder)).toEqual(["hopla-2026-11-11.db"]);
  expect(countTasks(join(backupFolder, "hopla-2026-11-11.db"))).toBe(1);
});

test("only the 30 most recent backups are kept, other files are left alone", async () => {
  await backUpDatabase(databasePath, backupFolder, new Date(2026, 9, 1));
  for (let day = 2; day <= 30; day += 1) {
    writeFileSync(join(backupFolder, `hopla-2026-10-${String(day).padStart(2, "0")}.db`), "");
  }
  writeFileSync(join(backupFolder, "notes.txt"), "");

  await backUpDatabase(databasePath, backupFolder, new Date(2026, 9, 31));

  const names = readdirSync(backupFolder);
  expect(names).toHaveLength(31);
  expect(names).not.toContain("hopla-2026-10-01.db");
  expect(names).toContain("hopla-2026-10-02.db");
  expect(names).toContain("hopla-2026-10-31.db");
  expect(names).toContain("notes.txt");
});

test("a migrated database has no pending migration", () => {
  expect(listPendingMigrationNames(databasePath)).toEqual([]);
});

test("a migration the database has not recorded is pending", () => {
  database.$client.exec(
    "delete from __drizzle_migrations where name = '20261129155520_initial_schema'",
  );

  expect(listPendingMigrationNames(databasePath)).toEqual(["20261129155520_initial_schema"]);
});

test("a database that a crash left in the middle of a write is repaired and has no pending migration", () => {
  const crashedDatabasePath = join(folder, "crashed.db");
  copyDatabaseDuringWrite(crashedDatabasePath);

  expect(listPendingMigrationNames(crashedDatabasePath)).toEqual([]);
  expect(countTasks(crashedDatabasePath)).toBe(1);
});

test("every migration is pending in a database whose first start was interrupted", () => {
  const emptyDatabasePath = join(folder, "empty.db");
  writeFileSync(emptyDatabasePath, "");

  expect(listPendingMigrationNames(emptyDatabasePath)).toEqual(
    readdirSync(MIGRATIONS_FOLDER).toSorted(),
  );
});

test("the copy taken before a migration is named after it and outlives the daily backups", async () => {
  await backUpDatabaseBeforeMigration(databasePath, backupFolder, "20270101000000_next");
  for (let day = 1; day <= 31; day += 1) {
    await backUpDatabase(databasePath, backupFolder, new Date(2026, 9, day));
  }

  const names = readdirSync(backupFolder);
  expect(names).toContain("hopla-before-20270101000000_next.db");
  expect(countTasks(join(backupFolder, "hopla-before-20270101000000_next.db"))).toBe(1);
});

test("a daily backup that fails is logged and does not reject", async () => {
  const logError = vi.spyOn(console, "error").mockImplementation(() => {});
  writeFileSync(backupFolder, "a file where the folder should be");

  await runDailyBackup(databasePath, backupFolder, new Date(2026, 10, 11, 9, 30));

  expect(logError).toHaveBeenCalledWith("The daily backup failed", expect.any(Error));
  logError.mockRestore();
});

test("a copy before a migration that fails rejects, so that the migration does not run", async () => {
  writeFileSync(backupFolder, "a file where the folder should be");

  await expect(
    backUpDatabaseBeforeMigration(databasePath, backupFolder, "20270101000000_next"),
  ).rejects.toThrow("EEXIST");
});

test("a second copy before the same migration replaces the first one", async () => {
  await backUpDatabaseBeforeMigration(databasePath, backupFolder, "20270101000000_next");
  createTask(database, { actorId: ACTOR_ID, title: "Write the report" });

  await backUpDatabaseBeforeMigration(databasePath, backupFolder, "20270101000000_next");

  expect(countTasks(join(backupFolder, "hopla-before-20270101000000_next.db"))).toBe(2);
});

test("what an interrupted backup left behind does not pass for a backup, nor prevent the next one", async () => {
  mkdirSync(backupFolder);
  writeFileSync(join(backupFolder, "hopla-backup-in-progress.db"), "interrupted");
  writeFileSync(join(backupFolder, "hopla-backup-in-progress.db-journal"), "interrupted");

  await backUpDatabase(databasePath, backupFolder, new Date(2026, 10, 11, 9, 30));

  expect(readdirSync(backupFolder)).toEqual(["hopla-2026-11-11.db"]);
  expect(countTasks(join(backupFolder, "hopla-2026-11-11.db"))).toBe(1);
});
