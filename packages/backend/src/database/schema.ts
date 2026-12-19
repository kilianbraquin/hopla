import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  primaryKey,
  sqliteTable,
  text,
  unique,
} from "drizzle-orm/sqlite-core";

export const ACTIVE_TASK_STATUSES = ["TODO", "IN_PROGRESS", "WAITING"] as const;

export const FINAL_TASK_STATUSES = ["DONE", "CANCELED"] as const;

export const TASK_STATUSES = [...ACTIVE_TASK_STATUSES, ...FINAL_TASK_STATUSES] as const;

export type TaskStatus = (typeof TASK_STATUSES)[number];

const taskStatusList = sql.raw(TASK_STATUSES.map((status) => `'${status}'`).join(", "));

export const tasks = sqliteTable(
  "tasks",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    title: text("title").notNull(),
    description: text("description"),
    status: text("status", { enum: TASK_STATUSES }).notNull(),
    projectId: integer("project_id").references(() => projects.id),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
    archivedAt: integer("archived_at", { mode: "timestamp_ms" }),
  },
  (table) => [
    check("tasks_status_check", sql`${table.status} in (${taskStatusList})`),
    index("tasks_status_index").on(table.status),
    // The Archive page reads the archived tasks in this order, a page at a time.
    index("tasks_archived_at_updated_at_index").on(table.archivedAt, table.updatedAt),
  ],
);

export const subtasks = sqliteTable(
  "subtasks",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    taskId: integer("task_id")
      .notNull()
      .references(() => tasks.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    checked: integer("checked", { mode: "boolean" }).notNull(),
    position: integer("position").notNull(),
  },
  (table) => [index("subtasks_task_id_index").on(table.taskId)],
);

export const links = sqliteTable(
  "links",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    taskId: integer("task_id")
      .notNull()
      .references(() => tasks.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
  },
  (table) => [unique("links_task_id_url_unique").on(table.taskId, table.url)],
);

export const LINK_OBSERVATION_KINDS = ["status", "comments", "checks"] as const;

export const linkObservations = sqliteTable(
  "link_observations",
  {
    linkId: integer("link_id")
      .notNull()
      .references(() => links.id, { onDelete: "cascade" }),
    kind: text("kind", { enum: LINK_OBSERVATION_KINDS }).notNull(),
    value: text("value", { mode: "json" }).notNull(),
    seenValue: text("seen_value", { mode: "json" }).notNull(),
    changedAt: integer("changed_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [primaryKey({ columns: [table.linkId, table.kind] })],
);

export const PROJECT_COLORS = [
  "teal",
  "sky",
  "amber",
  "fuchsia",
  "emerald",
  "rose",
  "lime",
  "indigo",
  "violet",
  "orange",
  "yellow",
  "green",
  "cyan",
  "blue",
  "purple",
  "pink",
] as const;

export type ProjectColor = (typeof PROJECT_COLORS)[number];

const projectColorList = sql.raw(PROJECT_COLORS.map((color) => `'${color}'`).join(", "));

export const projects = sqliteTable(
  "projects",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    name: text("name").notNull(),
    description: text("description"),
    color: text("color", { enum: PROJECT_COLORS }).notNull(),
    position: integer("position").notNull(),
  },
  (table) => [check("projects_color_check", sql`${table.color} in (${projectColorList})`)],
);

export const tags = sqliteTable(
  "tags",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    name: text("name").notNull(),
    position: integer("position").notNull(),
  },
  (table) => [unique("tags_name_unique").on(table.name)],
);

export const taskTags = sqliteTable(
  "task_tags",
  {
    taskId: integer("task_id")
      .notNull()
      .references(() => tasks.id, { onDelete: "cascade" }),
    tagId: integer("tag_id")
      .notNull()
      .references(() => tags.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.taskId, table.tagId] })],
);

export const EXTERNAL_ACTOR_TOOLS = ["claude-code", "other"] as const;

const ACTOR_TOOLS = [...EXTERNAL_ACTOR_TOOLS, "client"] as const;

const actorToolList = sql.raw(ACTOR_TOOLS.map((tool) => `'${tool}'`).join(", "));

export const actors = sqliteTable(
  "actors",
  {
    id: text("id").primaryKey(),
    tool: text("tool", { enum: ACTOR_TOOLS }).notNull(),
    sessionId: text("session_id"),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [
    unique("actors_tool_session_id_unique").on(table.tool, table.sessionId),
    check("actors_tool_check", sql`${table.tool} in (${actorToolList})`),
  ],
);

export const taskActors = sqliteTable(
  "task_actors",
  {
    taskId: integer("task_id")
      .notNull()
      .references(() => tasks.id, { onDelete: "cascade" }),
    actorId: text("actor_id")
      .notNull()
      .references(() => actors.id),
    hasChangedTask: integer("has_changed_task", { mode: "boolean" }).notNull(),
    lastActivityAt: integer("last_activity_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [primaryKey({ columns: [table.taskId, table.actorId] })],
);

export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value", { mode: "json" }).notNull(),
});

export const integrationConnections = sqliteTable("integration_connections", {
  integrationId: text("integration_id").primaryKey(),
  value: text("value", { mode: "json" }).notNull(),
});

export const taskSuggestions = sqliteTable("task_suggestions", {
  url: text("url").primaryKey(),
  integrationId: text("integration_id").notNull(),
  title: text("title").notNull(),
  ignored: integer("ignored", { mode: "boolean" }).notNull(),
});
