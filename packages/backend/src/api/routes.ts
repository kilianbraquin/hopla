import { Hono } from "hono";
import type { Database } from "../database/client.ts";
import { createSynchronizer } from "../synchronization/synchronizer.ts";
import { createClaudeCodeRoutes } from "./claude-code-routes.ts";
import { createGithubRoutes } from "./github-routes.ts";
import { createInboxRoutes } from "./inbox-routes.ts";
import { createJiraRoutes } from "./jira-routes.ts";
import { createLinkEventRoutes } from "./link-event-routes.ts";
import { createLinkPageRoutes } from "./link-page-routes.ts";
import { createLinkRoutes } from "./link-routes.ts";
import { createProjectRoutes } from "./project-routes.ts";
import { createRepositoryRoutes } from "./repository-routes.ts";
import { createSettingsRoutes } from "./settings-routes.ts";
import { createTagRoutes } from "./tag-routes.ts";
import { createTaskRoutes } from "./task-routes.ts";
import { createVersionRoutes } from "./version-routes.ts";

export function createApiRoutes(database: Database, synchronizer = createSynchronizer(database)) {
  return new Hono()
    .route("/", createTaskRoutes(database))
    .route("/", createProjectRoutes(database))
    .route("/", createTagRoutes(database))
    .route("/", createLinkRoutes(database))
    .route("/", createLinkEventRoutes(database))
    .route("/", createLinkPageRoutes())
    .route("/", createSettingsRoutes(database))
    .route("/", createRepositoryRoutes(database))
    .route("/", createVersionRoutes())
    .route("/", createClaudeCodeRoutes(database))
    .route("/", createJiraRoutes(database))
    .route("/", createGithubRoutes(database))
    .route("/", createInboxRoutes(database, synchronizer));
}

export type ApiRoutes = ReturnType<typeof createApiRoutes>;
