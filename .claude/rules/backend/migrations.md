---
paths:
  - "packages/backend/src/database/schema.ts"
  - "packages/backend/drizzle.config.ts"
  - "packages/backend/drizzle/**"
  - "packages/backend/tests/migrations.test.ts"
---

# Migrations

- After a change to `database/schema.ts`, generate the migration with `db:generate` and commit it. Migrations are applied at startup.
- A migration that rebuilds `tasks`, `projects` or `tags` deletes the rows that cascade from them: migrations run in a transaction, where the `PRAGMA foreign_keys=OFF` that drizzle-kit writes does nothing, and SQLite empties a table before it drops it. One that rebuilds `tasks` also empties `parent_task_id` in every task, as its foreign key is `set null`. Do not generate one without rewriting it so that it keeps these rows and values, and check it on a copy of a database.
- Change a `CHECK` constraint in place (`ALTER TABLE … DROP CONSTRAINT`, then `ADD CONSTRAINT`) instead of keeping the rebuild that drizzle-kit generates for it: no table is dropped, so no row has to be kept aside.
- Write the name of the constraint that `DROP CONSTRAINT` removes without quotes: SQLite 3.53.0 finds no constraint by a quoted name, and the checks, which run on a later version, do not tell.
- Migrate the stored value of the `listedSubtaskStatuses` setting in the migration that adds a status to `ACTIVE_TASK_STATUSES`, removes one or renames one: a status that the value lacks hides its subtasks from whoever has changed the setting, and one that the schema no longer knows makes `getSettings` throw, for every setting.
