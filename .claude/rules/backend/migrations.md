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
