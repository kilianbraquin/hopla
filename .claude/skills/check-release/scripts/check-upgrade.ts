// Usage: node check-upgrade.ts <folder of prepare-releases.sh> <database>
// Migrates a copy of the database with the last release, then with the next one, and tells what the
// next one changed in it and whether it reads what is stored, in names and counts alone, as the
// database can be the one of the user.
import { copyFileSync, mkdtempSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import { backup, DatabaseSync } from "node:sqlite";
import { pathToFileURL } from "node:url";

type Row = Record<string, unknown>;
type Table = { columns: string[]; rowsByKey: Map<string, Row> };
type OpenedDatabase = { $client: DatabaseSync };

const MIGRATIONS_TABLE = "__drizzle_migrations";
// The table where SQLite keeps the last id of each table, which has no primary key.
const LAST_IDS_TABLE = "sqlite_sequence";

function readTableNames(database: DatabaseSync): string[] {
  return database
    .prepare("select name from sqlite_master where type = 'table' and name <> ? order by name")
    .all(MIGRATIONS_TABLE)
    .map(({ name }) => String(name));
}

function readKeyColumns(database: DatabaseSync, tableName: string): string[] {
  if (tableName === LAST_IDS_TABLE) {
    return ["name"];
  }
  // Sorted by name: a migration that only moves the columns of a key changes no row.
  const keyColumns = database
    .prepare("select name from pragma_table_info(?) where pk > 0 order by name")
    .all(tableName)
    .map(({ name }) => String(name));
  if (keyColumns.length === 0) {
    throw new Error(`The table ${tableName} has no primary key to compare its rows by`);
  }
  return keyColumns;
}

function readTable(database: DatabaseSync, name: string): Table {
  const keyColumns = readKeyColumns(database, name);
  const columns = database.prepare("select name from pragma_table_info(?)").all(name);
  const rows = database.prepare(`select * from "${name}"`).all();
  return {
    columns: columns.map((column) => String(column.name)),
    rowsByKey: new Map(
      rows.map((row) => [JSON.stringify(keyColumns.map((column) => row[column])), row]),
    ),
  };
}

function countMissingKeys(table: Table, otherTable: Table): number {
  return [...table.rowsByKey.keys()].filter((key) => !otherTable.rowsByKey.has(key)).length;
}

function countValues(table: Table, column: string): number {
  return [...table.rowsByKey.values()].filter((row) => row[column] !== null).length;
}

function countChangedRows(before: Table, after: Table, column: string): number {
  return [...before.rowsByKey].filter(([key, row]) => {
    const migratedRow = after.rowsByKey.get(key);
    return migratedRow !== undefined && migratedRow[column] !== row[column];
  }).length;
}

function describeTableChanges(before: Table, after: Table): string[] {
  const removedColumns = before.columns.filter((column) => !after.columns.includes(column));
  const addedColumns = after.columns.filter((column) => !before.columns.includes(column));
  const lostRowCount = countMissingKeys(before, after);
  const addedRowCount = countMissingKeys(after, before);
  const changedColumns = before.columns
    .filter((column) => after.columns.includes(column))
    .map((column) => ({ column, changedRowCount: countChangedRows(before, after, column) }))
    .filter(({ changedRowCount }) => changedRowCount > 0);
  return [
    ...removedColumns.map(
      (column) => `column ${column} REMOVED with ${countValues(before, column)} values`,
    ),
    ...addedColumns.map(
      (column) => `column ${column} added with ${countValues(after, column)} values`,
    ),
    ...(lostRowCount > 0 ? [`${lostRowCount} ROWS LOST`] : []),
    ...(addedRowCount > 0 ? [`${addedRowCount} rows added`] : []),
    ...changedColumns.map(
      ({ column, changedRowCount }) => `${column} changed in ${changedRowCount} rows`,
    ),
  ];
}

function reportTables(before: DatabaseSync, after: DatabaseSync): void {
  const namesBefore = readTableNames(before);
  const namesAfter = readTableNames(after);
  for (const name of namesBefore) {
    const tableBefore = readTable(before, name);
    const rowCount = `${tableBefore.rowsByKey.size} rows`;
    if (!namesAfter.includes(name)) {
      console.log(`${name}: TABLE REMOVED with ${rowCount}`);
      continue;
    }
    const changes = describeTableChanges(tableBefore, readTable(after, name));
    console.log(`${name}: ${rowCount}, ${changes.length === 0 ? "unchanged" : changes.join(", ")}`);
  }
  for (const name of namesAfter.filter((nameAfter) => !namesBefore.includes(nameAfter))) {
    console.log(`${name}: table added with ${readTable(after, name).rowsByKey.size} rows`);
  }
}

function readMigrationNames(database: DatabaseSync): string[] {
  return database
    .prepare(`select name from ${MIGRATIONS_TABLE}`)
    .all()
    .map(({ name }) => String(name));
}

function reportMigrations(before: DatabaseSync, after: DatabaseSync): void {
  const namesBefore = readMigrationNames(before);
  const appliedNames = readMigrationNames(after).filter((name) => !namesBefore.includes(name));
  console.log(
    `migrations applied: ${appliedNames.length === 0 ? "none" : appliedNames.join(", ")}`,
  );
}

function countOrphanRows(database: DatabaseSync): number {
  return database.prepare("pragma foreign_key_check").all().length;
}

function requireSoundMigration(before: DatabaseSync, after: DatabaseSync): void {
  const integrity = after.prepare("pragma integrity_check").get()?.integrity_check;
  if (integrity !== "ok") {
    throw new Error("The migrated database is corrupt");
  }
  const newOrphanCount = countOrphanRows(after) - countOrphanRows(before);
  if (newOrphanCount > 0) {
    throw new Error(`The migration leaves ${newOrphanCount} rows that refer to a missing row`);
  }
}

async function copyDatabase(sourcePath: string, copyPath: string): Promise<void> {
  const source = new DatabaseSync(sourcePath, { readOnly: true });
  try {
    await backup(source, copyPath);
  } finally {
    source.close();
  }
}

async function importFunction<Imported>(
  releaseFolder: string,
  path: string,
  functionName: string,
): Promise<Imported> {
  const modulePath = join(releaseFolder, "packages/backend/src", path);
  const importedModule = (await import(pathToFileURL(modulePath).href)) as Record<string, unknown>;
  const importedFunction = importedModule[functionName];
  if (typeof importedFunction !== "function") {
    throw new Error(`${modulePath} exports no ${functionName}: this script is outdated`);
  }
  return importedFunction as Imported;
}

async function migrate(releaseFolder: string, databasePath: string): Promise<OpenedDatabase> {
  const openDatabase = await importFunction<(path: string) => OpenedDatabase>(
    releaseFolder,
    "database/client.ts",
    "openDatabase",
  );
  return openDatabase(databasePath);
}

function selectLinkObservationRows({ $client }: OpenedDatabase): Row[] {
  return $client
    .prepare("select link_id as linkId, kind, seen_value as seenValue from link_observations")
    .all();
}

// Writes to the database: the tables are compared before.
async function requireReadableData(releaseFolder: string, database: OpenedDatabase): Promise<void> {
  function importAction<Result>(fileName: string, actionName: string) {
    return importFunction<(database: OpenedDatabase, input?: object) => Result>(
      releaseFolder,
      join("actions", fileName),
      actionName,
    );
  }
  const getSettings = await importAction<object>("settings.ts", "getSettings");
  const listTasks = await importAction<{ id: number }[]>("task-queries.ts", "listTasks");
  const getTask = await importAction<object>("task-queries.ts", "getTask");
  const updateLinkObservationSeenValues = await importAction<void>(
    "link-observations.ts",
    "updateLinkObservationSeenValues",
  );
  const getJiraConnection = await importAction<object | undefined>(
    "jira-connection.ts",
    "getJiraConnection",
  );
  const listTaskSuggestions = await importAction<object[]>(
    "task-suggestions.ts",
    "listTaskSuggestions",
  );

  // Outside of the reads below: a column that was renamed makes this script outdated, not the data
  // unreadable.
  const linkObservationRows = selectLinkObservationRows(database);

  const countReadsByName: Record<string, () => number> = {
    settings: () => Object.keys(getSettings(database)).length,
    tasks: () => listTasks(database, {}).map(({ id }) => getTask(database, { taskId: id })).length,
    // No action reads every observation. This one parses the stored value and the seen one of each
    // observation it is given.
    "link observations": () => {
      const observations = linkObservationRows.map((row) => ({
        ...row,
        seenValue: JSON.parse(String(row.seenValue)),
      }));
      updateLinkObservationSeenValues(database, { observations });
      return observations.length;
    },
    "Jira connection": () => (getJiraConnection(database) === undefined ? 0 : 1),
    "task suggestions of the enabled integrations": () => listTaskSuggestions(database).length,
  };

  const unreadableNames: string[] = [];
  for (const [name, countReads] of Object.entries(countReadsByName)) {
    try {
      console.log(`${name}: ${countReads()} read`);
    } catch (error) {
      // The message of an error can hold the value that could not be read: only its class is told.
      const errorClass = error instanceof Error ? error.constructor.name : typeof error;
      console.log(`${name}: UNREADABLE (${errorClass})`);
      unreadableNames.push(name);
    }
  }
  if (unreadableNames.length > 0) {
    throw new Error(`The next release cannot read: ${unreadableNames.join(", ")}`);
  }
}

async function checkUpgrade(folder: string, databasePath: string): Promise<void> {
  const nextReleaseFolder = join(folder, "archive/hopla");
  // In the folder of the check, which is deleted at its end, even when this script is interrupted.
  const copyFolder = mkdtempSync(join(folder, "upgrade-"));
  try {
    const lastReleasePath = join(copyFolder, "last-release.db");
    await copyDatabase(databasePath, lastReleasePath);
    const lastRelease = await migrate(join(folder, "last-release"), lastReleasePath);
    lastRelease.$client.close();

    const nextReleasePath = join(copyFolder, "next-release.db");
    copyFileSync(lastReleasePath, nextReleasePath);
    const nextRelease = await migrate(nextReleaseFolder, nextReleasePath);
    const before = new DatabaseSync(lastReleasePath, { readOnly: true });
    try {
      reportMigrations(before, nextRelease.$client);
      reportTables(before, nextRelease.$client);
      requireSoundMigration(before, nextRelease.$client);
      await requireReadableData(nextReleaseFolder, nextRelease);
    } finally {
      before.close();
      nextRelease.$client.close();
    }
  } finally {
    rmSync(copyFolder, { recursive: true });
  }
}

const [folder, databasePath] = process.argv.slice(2);
if (folder === undefined || databasePath === undefined) {
  throw new Error("Usage: node check-upgrade.ts <folder of prepare-releases.sh> <database>");
}
await checkUpgrade(resolve(folder), databasePath);
