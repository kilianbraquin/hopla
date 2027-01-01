import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import { readMigrationFiles } from "drizzle-orm/migrator";
import { beforeEach, expect, onTestFinished, test } from "vitest";
import { CLIENT_ACTOR_ID } from "../src/actions/actors.ts";
import { openDatabase } from "../src/database/client.ts";

const BACKEND_FOLDER = fileURLToPath(new URL("..", import.meta.url));
const DRIZZLE_KIT_EXECUTABLE = join(BACKEND_FOLDER, "node_modules/.bin/drizzle-kit");

const MIGRATIONS = readMigrationFiles({
  migrationsFolder: fileURLToPath(new URL("../drizzle", import.meta.url)),
});
const STATUS_REPLACEMENTS = [
  {
    migrationName: "20261220010634_replace_waiting_status_with_backlog",
    replacedStatus: "WAITING",
    newStatus: "IN_PROGRESS",
  },
  {
    migrationName: "20261225220308_rename_todo_status_to_next",
    replacedStatus: "TODO",
    newStatus: "NEXT",
  },
];

const SETTING_REMOVALS = [
  {
    migrationName: "20261223194024_remove_getting_started_guide_setting",
    removedKey: "isGettingStartedGuideHidden",
    storedValue: "true",
  },
  {
    migrationName: "20270101011243_remove_signals_and_link_observations",
    removedKey: "enabledSignalKinds",
    storedValue: '{"jira":["status"],"github":[]}',
  },
];

const ARCHIVED_TASK = `
  insert into tasks (id, title, status, created_at, updated_at, archived_at) values (2, 'Clean up old invoices', 'DONE', 3, 4, 4);
`;
const DELETED_TASK = `
  insert into tasks (id, title, status, created_at, updated_at) values (3, 'Rename the export', 'TODO', 5, 5);
  delete from tasks where id = 3;
`;
const PARENT_TASK = `
  insert into tasks (id, title, status, created_at, updated_at) values (3, 'Ship the export', 'NEXT', 5, 6);
  update tasks set parent_task_id = 3 where id = 1;
`;
const LINK_OBSERVATION = `
  insert into link_observations (link_id, kind, value, seen_value, changed_at) values (1, 'status', '"approved"', '"open"', 1);
`;

const WAITING_STATUS_MIGRATION_NAME = "20270101191413_add_waiting_status";

let database: DatabaseSync;

beforeEach(() => {
  database = new DatabaseSync(":memory:", { enableForeignKeyConstraints: true });
});

// The migrator of drizzle runs a migration in a transaction of a connection that enforces foreign keys, where the rows that cascade from a dropped table are deleted whatever the migration sets `PRAGMA foreign_keys` to.
function applyMigrations(migrations: typeof MIGRATIONS) {
  for (const migration of migrations) {
    database.exec("begin");
    for (const statement of migration.sql) {
      database.exec(statement);
    }
    database.exec("commit");
  }
}

function applyMigrationsBefore(migrationName: string) {
  applyMigrations(MIGRATIONS.filter((migration) => migration.name < migrationName));
}

function applyMigration(migrationName: string) {
  applyMigrations(MIGRATIONS.filter((migration) => migration.name === migrationName));
}

function insertTaskWithLinkTagAndActor(status: string) {
  database.exec(`
    insert into projects (id, name, color, position) values (1, 'billing', 'teal', 0);
    insert into tasks (id, title, description, status, project_id, created_at, updated_at) values (1, 'Review the invoice export', 'Cover the third quarter.', '${status}', 1, 1, 2);
    insert into links (id, task_id, url) values (1, 1, 'https://github.com/acme/shop/pull/12');
    insert into tags (id, name, position) values (1, 'urgent', 0);
    insert into task_tags (task_id, tag_id) values (1, 1);
    insert into task_actors (task_id, actor_id, has_changed_task, last_activity_at) values (1, '${CLIENT_ACTOR_ID}', 1, 1);
  `);
}

function insertSetting(key: string, value: string) {
  database.prepare("insert into settings (key, value) values (?, ?)").run(key, value);
}

function readTables(tables: string[]) {
  return tables.map((table) => ({
    table,
    rows: database.prepare(`select * from ${table} order by 1`).all(),
  }));
}

test.each(STATUS_REPLACEMENTS)(
  "replacing the status $replacedStatus with $newStatus changes no other field of a task",
  ({ migrationName, replacedStatus, newStatus }) => {
    applyMigrationsBefore(migrationName);
    insertTaskWithLinkTagAndActor(replacedStatus);
    database.exec(ARCHIVED_TASK);

    applyMigration(migrationName);

    expect(database.prepare("select * from tasks order by id").all()).toEqual([
      {
        id: 1,
        title: "Review the invoice export",
        description: "Cover the third quarter.",
        status: newStatus,
        project_id: 1,
        created_at: 1,
        updated_at: 2,
        archived_at: null,
      },
      {
        id: 2,
        title: "Clean up old invoices",
        description: null,
        status: "DONE",
        project_id: null,
        created_at: 3,
        updated_at: 4,
        archived_at: 4,
      },
    ]);
  },
);

test.each(STATUS_REPLACEMENTS)(
  "replacing the status $replacedStatus keeps the link, the tag and the actor of a task",
  ({ migrationName, replacedStatus }) => {
    const tables = ["links", "link_observations", "task_tags", "task_actors"];
    applyMigrationsBefore(migrationName);
    insertTaskWithLinkTagAndActor(replacedStatus);
    database.exec(LINK_OBSERVATION);
    const rowsBeforeMigration = readTables(tables);

    applyMigration(migrationName);

    expect(readTables(tables)).toEqual(rowsBeforeMigration);
  },
);

test.each(STATUS_REPLACEMENTS)(
  "replacing the status $replacedStatus keeps the indexes of the tasks",
  ({ migrationName }) => {
    applyMigrationsBefore(migrationName);

    applyMigration(migrationName);

    const indexNames = database
      .prepare("select name from sqlite_master where type = 'index' and tbl_name = 'tasks'")
      .all()
      .map((index) => index.name);
    expect(indexNames).toEqual(
      expect.arrayContaining(["tasks_status_index", "tasks_archived_at_updated_at_index"]),
    );
  },
);

test.each(STATUS_REPLACEMENTS)(
  "replacing the status $replacedStatus gives no new task the id of a deleted one",
  ({ migrationName, replacedStatus }) => {
    applyMigrationsBefore(migrationName);
    insertTaskWithLinkTagAndActor(replacedStatus);
    database.exec(`${ARCHIVED_TASK}${DELETED_TASK}`);

    applyMigration(migrationName);

    const newTask = database
      .prepare(
        "insert into tasks (title, status, created_at, updated_at) values ('Ship the export', 'BACKLOG', 6, 6) returning id",
      )
      .get();
    expect(newTask).toEqual({ id: 4 });
  },
);

test("adding the status WAITING keeps the tasks, with their parent task, their links, their tags and their actors", () => {
  const tables = ["tasks", "links", "task_tags", "task_actors"];
  applyMigrationsBefore(WAITING_STATUS_MIGRATION_NAME);
  insertTaskWithLinkTagAndActor("IN_PROGRESS");
  database.exec(`${ARCHIVED_TASK}${PARENT_TASK}`);
  const rowsBeforeMigration = readTables(tables);

  applyMigration(WAITING_STATUS_MIGRATION_NAME);

  expect(readTables(tables)).toEqual(rowsBeforeMigration);
});

test.each([
  {
    storedValue: '["BACKLOG","NEXT","IN_PROGRESS"]',
    newValue: '["BACKLOG","NEXT","IN_PROGRESS","WAITING"]',
  },
  { storedValue: '["BACKLOG","NEXT"]', newValue: '["BACKLOG","NEXT"]' },
])(
  "adding the status WAITING lists the subtasks that wait only where the ones in progress are listed: $storedValue",
  ({ storedValue, newValue }) => {
    applyMigrationsBefore(WAITING_STATUS_MIGRATION_NAME);
    insertSetting("listedSubtaskStatuses", storedValue);
    insertSetting("newSessionPrompt", '"IN_PROGRESS"');

    applyMigration(WAITING_STATUS_MIGRATION_NAME);

    expect(database.prepare("select key, value from settings order by key").all()).toEqual([
      { key: "listedSubtaskStatuses", value: newValue },
      { key: "newSessionPrompt", value: '"IN_PROGRESS"' },
    ]);
  },
);

test.each(SETTING_REMOVALS)(
  "removing the setting $removedKey deletes its stored value and no other setting",
  ({ migrationName, removedKey, storedValue }) => {
    applyMigrationsBefore(migrationName);
    insertSetting(removedKey, storedValue);
    insertSetting("newSessionPrompt", '"Resume {task}"');

    applyMigration(migrationName);

    expect(database.prepare("select key, value from settings").all()).toEqual([
      { key: "newSessionPrompt", value: '"Resume {task}"' },
    ]);
  },
);

test("the migrations create the database that the schema describes", () => {
  const databaseFolder = mkdtempSync(join(tmpdir(), "hopla-migrations-"));
  onTestFinished(() => rmSync(databaseFolder, { recursive: true }));
  const databasePath = join(databaseFolder, "hopla.db");
  openDatabase(databasePath).$client.close();

  const missingChanges = execFileSync(
    DRIZZLE_KIT_EXECUTABLE,
    [
      "push",
      "--explain",
      "--output=json",
      "--dialect=sqlite",
      "--schema=src/database/schema.ts",
      `--url=${databasePath}`,
    ],
    { cwd: BACKEND_FOLDER, encoding: "utf8" },
  );

  expect(JSON.parse(missingChanges)).toEqual({ status: "no_changes", dialect: "sqlite" });
});
