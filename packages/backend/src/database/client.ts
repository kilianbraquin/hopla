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

export function listPendingMigrationNames(path: string): string[] {
  const database = new DatabaseSync(path, { readOnly: true });
  try {
    const appliedMigrationNames = new Set(
      database
        .prepare("select name from __drizzle_migrations")
        .all()
        .map((migration) => migration.name),
    );
    return readMigrationFiles({ migrationsFolder: MIGRATIONS_FOLDER })
      .map((migration) => migration.name)
      .filter((name) => !appliedMigrationNames.has(name));
  } finally {
    database.close();
  }
}

export type Database = ReturnType<typeof openDatabase>;
export type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];
