import { createProject } from "../../src/actions/projects.ts";
import { createTask } from "../../src/actions/tasks.ts";
import type { Database } from "../../src/database/client.ts";
import { links, tasks, taskTags } from "../../src/database/schema.ts";
import { openTestDatabase } from "../test-database.ts";

export function openDatabaseWithSampleTasks() {
  const database = openTestDatabase();
  const billingProjectId = createProject(database, { actorId: "agent-00000001", name: "billing" });
  const reportTaskId = createTask(database, {
    actorId: "agent-00000001",
    title: "Write the quarterly report",
    status: "TODO",
    links: ["https://acme.atlassian.net/browse/PROJ-7"],
  });
  const invoiceTaskId = createTask(database, {
    actorId: "agent-00000001",
    title: "Fix the invoice export",
    status: "TODO",
    projectId: billingProjectId,
    links: ["https://github.com/acme/app/pull/12"],
  });
  const cleanupTaskId = createTask(database, {
    actorId: "agent-00000001",
    title: "Clean up old invoices",
    status: "DONE",
    projectId: billingProjectId,
  });
  return { database, billingProjectId, reportTaskId, invoiceTaskId, cleanupTaskId };
}

// SQLite refuses a query with more than 32,766 variables.
export const TASK_COUNT_BEYOND_SQLITE_VARIABLE_LIMIT = 32_767;

const INSERTED_TASK_COUNT_PER_QUERY = 1000;

// Inserts the rows itself, as createTask takes seconds for that many tasks.
export function insertTasksBeyondSqliteVariableLimit(
  database: Database,
  { projectId, tagId }: { projectId: number; tagId: number },
): void {
  const now = new Date();
  const newTasks = Array.from({ length: TASK_COUNT_BEYOND_SQLITE_VARIABLE_LIMIT }, (_, index) => ({
    title: `Renew certificate ${index + 1}`,
    status: "TODO" as const,
    projectId,
    createdAt: now,
    updatedAt: now,
  }));

  database.transaction((transaction) => {
    for (let start = 0; start < newTasks.length; start += INSERTED_TASK_COUNT_PER_QUERY) {
      const insertedTasks = transaction
        .insert(tasks)
        .values(newTasks.slice(start, start + INSERTED_TASK_COUNT_PER_QUERY))
        .returning({ id: tasks.id, title: tasks.title })
        .all();
      transaction
        .insert(links)
        .values(
          insertedTasks.map(({ id, title }) => ({
            taskId: id,
            url: `https://certificates.example.com/${title.replaceAll(" ", "-")}`,
          })),
        )
        .run();
      transaction
        .insert(taskTags)
        .values(insertedTasks.map(({ id }) => ({ taskId: id, tagId })))
        .run();
    }
  });
}

export function ids(tasks: { id: number }[]): number[] {
  return tasks.map((task) => task.id);
}
