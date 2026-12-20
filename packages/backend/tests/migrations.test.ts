import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import { readMigrationFiles } from "drizzle-orm/migrator";
import { beforeEach, expect, test } from "vitest";
import { CLIENT_ACTOR_ID } from "../src/actions/actors.ts";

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

const WAITING_TASK_WITH_LINK_TAG_AND_ACTOR = `
  insert into tasks (id, title, status, created_at, updated_at) values (1, 'Review the invoice export', 'WAITING', 1, 1);
  insert into links (id, task_id, url) values (1, 1, 'https://github.com/acme/shop/pull/12');
  insert into link_observations (link_id, kind, value, seen_value, changed_at) values (1, 'status', '"approved"', '"approved"', 1);
  insert into tags (id, name, position) values (1, 'billing', 0);
  insert into task_tags (task_id, tag_id) values (1, 1);
  insert into task_actors (task_id, actor_id, has_changed_task, last_activity_at) values (1, '${CLIENT_ACTOR_ID}', 1, 1);
`;
const DELETED_TASK = `
  insert into tasks (id, title, status, created_at, updated_at) values (2, 'Rename the export', 'TODO', 2, 2);
  delete from tasks where id = 2;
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

test("replacing the waiting status sets a waiting task in progress and keeps its link, its tag and its actor", () => {
  applyMigrations(EARLIER_MIGRATIONS);
  database.exec(WAITING_TASK_WITH_LINK_TAG_AND_ACTOR);

  applyMigrations(WAITING_STATUS_REPLACEMENT);

  expect(database.prepare("select status from tasks where id = 1").get()).toEqual({
    status: "IN_PROGRESS",
  });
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

test("replacing the waiting status gives no new task the id of a deleted one", () => {
  applyMigrations(EARLIER_MIGRATIONS);
  database.exec(`${WAITING_TASK_WITH_LINK_TAG_AND_ACTOR}${DELETED_TASK}`);

  applyMigrations(WAITING_STATUS_REPLACEMENT);

  const newTask = database
    .prepare(
      "insert into tasks (title, status, created_at, updated_at) values ('Ship the export', 'BACKLOG', 3, 3) returning id",
    )
    .get();
  expect(newTask).toEqual({ id: 3 });
});
