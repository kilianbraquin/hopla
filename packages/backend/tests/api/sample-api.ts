import { createProject } from "../../src/actions/projects.ts";
import { createTask } from "../../src/actions/tasks.ts";
import { createApp } from "../../src/app.ts";
import { TEST_HOST } from "../test-app.ts";
import { openTestDatabase } from "../test-database.ts";

export const ACTOR_ID = "agent-00000001";

export function openApiWithSampleTasks() {
  const database = openTestDatabase();
  const app = createApp(database);
  const billingProjectId = createProject(database, { actorId: ACTOR_ID, name: "billing" });
  createTask(database, { actorId: ACTOR_ID, title: "Write the quarterly report", status: "TODO" });
  const invoiceTaskId = createTask(database, {
    actorId: ACTOR_ID,
    title: "Fix the invoice export",
    status: "TODO",
    projectId: billingProjectId,
  });
  const cleanupTaskId = createTask(database, {
    actorId: ACTOR_ID,
    title: "Clean up old invoices",
    status: "DONE",
    projectId: billingProjectId,
  });

  async function get(path: string): Promise<Response> {
    return app.request(path, { headers: { host: TEST_HOST } });
  }

  return { database, app, get, billingProjectId, invoiceTaskId, cleanupTaskId };
}

export type SampleApi = ReturnType<typeof openApiWithSampleTasks>;
