import { DatabaseSync, type SQLOutputValue } from "node:sqlite";
import { fileURLToPath } from "node:url";
import { readMigrationFiles } from "drizzle-orm/migrator";
import { drizzle } from "drizzle-orm/node-sqlite";
import { migrate } from "drizzle-orm/node-sqlite/migrator";

const MIGRATIONS_FOLDER = fileURLToPath(new URL("../../drizzle", import.meta.url));

const DIACRITICS = /\p{M}/gu;

// The daily backup reads the database from a second connection while the backend writes to
// it, and in a rollback journal the lock one takes makes the other fail at once.
export const BUSY_TIMEOUT_IN_MILLISECONDS = 5000;

// SQLite compares texts byte by byte, which sorts "Zoo" before "apple" and "étude" after both.
function toSortKey(text: SQLOutputValue): string {
  if (typeof text !== "string") {
    throw new TypeError("sort_key takes a text");
  }
  return text.normalize("NFD").replace(DIACRITICS, "").toLowerCase();
}

export function openDatabase(path: string) {
  const database = drizzle({
    connection: { path, enableForeignKeyConstraints: true, timeout: BUSY_TIMEOUT_IN_MILLISECONDS },
  });
  database.$client.function("sort_key", { deterministic: true }, toSortKey);
  migrate(database, { migrationsFolder: MIGRATIONS_FOLDER });
  return database;
}

function listAppliedMigrationNames(database: DatabaseSync): (SQLOutputValue | undefined)[] {
  const migrationsTable = database
    .prepare(
      "select name from sqlite_master where type = 'table' and name = '__drizzle_migrations'",
    )
    .get();
  // SQLite creates the file before the first migration creates this table: a crash in between
  // leaves a database without it.
  if (migrationsTable === undefined) {
    return [];
  }
  return database
    .prepare("select name from __drizzle_migrations")
    .all()
    .map((migration) => migration.name);
}

export function listPendingMigrationNames(path: string): string[] {
  // Not read-only: SQLite has to write to the database to roll back a write that a crash
  // interrupted, and refuses to read it until then.
  const database = new DatabaseSync(path, { timeout: BUSY_TIMEOUT_IN_MILLISECONDS });
  try {
    const appliedMigrationNames = new Set(listAppliedMigrationNames(database));
    return readMigrationFiles({ migrationsFolder: MIGRATIONS_FOLDER })
      .map((migration) => migration.name)
      .filter((name) => !appliedMigrationNames.has(name));
  } finally {
    database.close();
  }
}

export type Database = ReturnType<typeof openDatabase>;
export type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];
