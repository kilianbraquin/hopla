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
const WAITING_STATUS_REPLACEMENT_NAME = "20261220010634_replace_waiting_status_with_backlog";
const EARLIER_MIGRATIONS = MIGRATIONS.filter(
  (migration) => migration.name < WAITING_STATUS_REPLACEMENT_NAME,
);
const WAITING_STATUS_REPLACEMENT = MIGRATIONS.filter(
  (migration) => migration.name === WAITING_STATUS_REPLACEMENT_NAME,
);

const GUIDE_SETTING_REMOVAL_NAME = "20261223194024_remove_getting_started_guide_setting";
const MIGRATIONS_BEFORE_GUIDE_SETTING_REMOVAL = MIGRATIONS.filter(
  (migration) => migration.name < GUIDE_SETTING_REMOVAL_NAME,
);
const GUIDE_SETTING_REMOVAL = MIGRATIONS.filter(
  (migration) => migration.name === GUIDE_SETTING_REMOVAL_NAME,
);

const WAITING_TASK_WITH_LINK_TAG_AND_ACTOR = `
  insert into projects (id, name, color, position) values (1, 'billing', 'teal', 0);
  insert into tasks (id, title, description, status, project_id, created_at, updated_at) values (1, 'Review the invoice export', 'Cover the third quarter.', 'WAITING', 1, 1, 2);
  insert into links (id, task_id, url) values (1, 1, 'https://github.com/acme/shop/pull/12');
  insert into link_observations (link_id, kind, value, seen_value, changed_at) values (1, 'status', '"approved"', '"approved"', 1);
  insert into tags (id, name, position) values (1, 'urgent', 0);
  insert into task_tags (task_id, tag_id) values (1, 1);
  insert into task_actors (task_id, actor_id, has_changed_task, last_activity_at) values (1, '${CLIENT_ACTOR_ID}', 1, 1);
`;
const ARCHIVED_TASK = `
  insert into tasks (id, title, status, created_at, updated_at, archived_at) values (2, 'Clean up old invoices', 'DONE', 3, 4, 4);
`;
const DELETED_TASK = `
  insert into tasks (id, title, status, created_at, updated_at) values (3, 'Rename the export', 'TODO', 5, 5);
  delete from tasks where id = 3;
`;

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

test("replacing the waiting status sets a waiting task in progress and changes no other field of a task", () => {
  applyMigrations(EARLIER_MIGRATIONS);
  database.exec(`${WAITING_TASK_WITH_LINK_TAG_AND_ACTOR}${ARCHIVED_TASK}`);

  applyMigrations(WAITING_STATUS_REPLACEMENT);

  expect(database.prepare("select * from tasks order by id").all()).toEqual([
    {
      id: 1,
      title: "Review the invoice export",
      description: "Cover the third quarter.",
      status: "IN_PROGRESS",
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
});

test("replacing the waiting status keeps the link, the tag and the actor of a task", () => {
  applyMigrations(EARLIER_MIGRATIONS);
  database.exec(WAITING_TASK_WITH_LINK_TAG_AND_ACTOR);

  applyMigrations(WAITING_STATUS_REPLACEMENT);

  expect(database.prepare("select url from links where task_id = 1").all()).toEqual([
    { url: "https://github.com/acme/shop/pull/12" },
  ]);
  expect(database.prepare("select kind from link_observations where link_id = 1").all()).toEqual([
    { kind: "status" },
  ]);
  expect(database.prepare("select tag_id from task_tags where task_id = 1").all()).toEqual([
    { tag_id: 1 },
  ]);
  expect(database.prepare("select actor_id from task_actors where task_id = 1").all()).toEqual([
    { actor_id: CLIENT_ACTOR_ID },
  ]);
});

test("replacing the waiting status keeps the indexes of the tasks", () => {
  applyMigrations(EARLIER_MIGRATIONS);

  applyMigrations(WAITING_STATUS_REPLACEMENT);

  const indexNames = database
    .prepare("select name from sqlite_master where type = 'index' and tbl_name = 'tasks'")
    .all()
    .map((index) => index.name);
  expect(indexNames).toEqual(
    expect.arrayContaining(["tasks_status_index", "tasks_archived_at_updated_at_index"]),
  );
});

test("replacing the waiting status gives no new task the id of a deleted one", () => {
  applyMigrations(EARLIER_MIGRATIONS);
  database.exec(`${WAITING_TASK_WITH_LINK_TAG_AND_ACTOR}${ARCHIVED_TASK}${DELETED_TASK}`);

  applyMigrations(WAITING_STATUS_REPLACEMENT);

  const newTask = database
    .prepare(
      "insert into tasks (title, status, created_at, updated_at) values ('Ship the export', 'BACKLOG', 6, 6) returning id",
    )
    .get();
  expect(newTask).toEqual({ id: 4 });
});

test("removing the setting of the getting started guide deletes its stored value and no other setting", () => {
  applyMigrations(MIGRATIONS_BEFORE_GUIDE_SETTING_REMOVAL);
  database.exec(`
    insert into settings (key, value) values ('isGettingStartedGuideHidden', 'true'), ('newSessionPrompt', '"Resume {task}"');
  `);

  applyMigrations(GUIDE_SETTING_REMOVAL);

  expect(database.prepare("select key, value from settings").all()).toEqual([
    { key: "newSessionPrompt", value: '"Resume {task}"' },
  ]);
});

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
