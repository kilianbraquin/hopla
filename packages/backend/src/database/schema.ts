import { sql } from "drizzle-orm";
import {
  type AnySQLiteColumn,
  check,
  index,
  integer,
  primaryKey,
  sqliteTable,
  text,
  unique,
} from "drizzle-orm/sqlite-core";
import type { LinkEvent, WaitingFor } from "../actions/schemas.ts";

export const ACTIVE_TASK_STATUSES = ["BACKLOG", "NEXT", "WAITING", "IN_PROGRESS"] as const;

export const FINAL_TASK_STATUSES = ["DONE", "CANCELED"] as const;

export const TASK_STATUSES = [...ACTIVE_TASK_STATUSES, ...FINAL_TASK_STATUSES] as const;

export type TaskStatus = (typeof TASK_STATUSES)[number];

export function isFinalStatus(status: TaskStatus): boolean {
  return FINAL_TASK_STATUSES.some((finalStatus) => finalStatus === status);
}

const taskStatusList = sql.raw(TASK_STATUSES.map((status) => `'${status}'`).join(", "));

export const tasks = sqliteTable(
  "tasks",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    title: text("title").notNull(),
    description: text("description"),
    status: text("status", { enum: TASK_STATUSES }).notNull(),
    waitingFor: text("waiting_for", { mode: "json" }).$type<WaitingFor>(),
    projectId: integer("project_id").references(() => projects.id),
    parentTaskId: integer("parent_task_id").references((): AnySQLiteColumn => tasks.id, {
      onDelete: "set null",
    }),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
    archivedAt: integer("archived_at", { mode: "timestamp_ms" }),
  },
  (table) => [
    check("tasks_status_check", sql`${table.status} in (${taskStatusList})`),
    index("tasks_status_index").on(table.status),
    index("tasks_parent_task_id_index").on(table.parentTaskId),
    // The Archive page reads the archived tasks in this order, a page at a time.
    index("tasks_archived_at_updated_at_index").on(table.archivedAt, table.updatedAt),
  ],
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

export const followedLinks = sqliteTable("followed_links", {
  linkId: integer("link_id")
    .primaryKey()
    .references(() => links.id, { onDelete: "cascade" }),
  followedSince: integer("followed_since", { mode: "timestamp_ms" }).notNull(),
  // Where the last reading of the link stopped, in a form that its integration alone knows.
  lastReadPosition: text("last_read_position"),
});

export const linkEvents = sqliteTable(
  "link_events",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    linkId: integer("link_id")
      .notNull()
      .references(() => followedLinks.linkId, { onDelete: "cascade" }),
    externalId: text("external_id").notNull(),
    event: text("event", { mode: "json" }).$type<LinkEvent>().notNull(),
    authorName: text("author_name"),
    isAuthorBot: integer("is_author_bot", { mode: "boolean" }).notNull(),
    occurredAt: integer("occurred_at", { mode: "timestamp_ms" }).notNull(),
    seen: integer("seen", { mode: "boolean" }).notNull().default(false),
  },
  (table) => [unique("link_events_link_id_external_id_unique").on(table.linkId, table.externalId)],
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
  seen: integer("seen", { mode: "boolean" }).notNull().default(false),
});
