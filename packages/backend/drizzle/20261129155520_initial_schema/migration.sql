CREATE TABLE `actors` (
	`id` text PRIMARY KEY,
	`tool` text NOT NULL,
	`session_id` text,
	`created_at` integer NOT NULL,
	CONSTRAINT `actors_tool_session_id_unique` UNIQUE(`tool`,`session_id`),
	CONSTRAINT "actors_tool_check" CHECK("tool" in ('claude-code', 'other', 'client'))
);
--> statement-breakpoint
CREATE TABLE `integration_connections` (
	`integration_id` text PRIMARY KEY,
	`value` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `link_observations` (
	`link_id` integer NOT NULL,
	`kind` text NOT NULL,
	`value` text NOT NULL,
	`seen_value` text NOT NULL,
	`changed_at` integer NOT NULL,
	CONSTRAINT `link_observations_pk` PRIMARY KEY(`link_id`, `kind`),
	CONSTRAINT `fk_link_observations_link_id_links_id_fk` FOREIGN KEY (`link_id`) REFERENCES `links`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE `links` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`task_id` integer NOT NULL,
	`url` text NOT NULL,
	CONSTRAINT `fk_links_task_id_tasks_id_fk` FOREIGN KEY (`task_id`) REFERENCES `tasks`(`id`) ON DELETE CASCADE,
	CONSTRAINT `links_task_id_url_unique` UNIQUE(`task_id`,`url`)
);
--> statement-breakpoint
CREATE TABLE `projects` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`name` text NOT NULL,
	`description` text,
	`color` text NOT NULL,
	`position` integer NOT NULL,
	CONSTRAINT "projects_color_check" CHECK("color" in ('teal', 'sky', 'amber', 'fuchsia', 'emerald', 'rose', 'lime', 'indigo', 'violet', 'orange', 'yellow', 'green', 'cyan', 'blue', 'purple', 'pink'))
);
--> statement-breakpoint
CREATE TABLE `settings` (
	`key` text PRIMARY KEY,
	`value` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `subtasks` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`task_id` integer NOT NULL,
	`title` text NOT NULL,
	`checked` integer NOT NULL,
	`position` integer NOT NULL,
	CONSTRAINT `fk_subtasks_task_id_tasks_id_fk` FOREIGN KEY (`task_id`) REFERENCES `tasks`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE `tags` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`name` text NOT NULL CONSTRAINT `tags_name_unique` UNIQUE,
	`position` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `task_actors` (
	`task_id` integer NOT NULL,
	`actor_id` text NOT NULL,
	`has_changed_task` integer NOT NULL,
	`last_activity_at` integer NOT NULL,
	CONSTRAINT `task_actors_pk` PRIMARY KEY(`task_id`, `actor_id`),
	CONSTRAINT `fk_task_actors_task_id_tasks_id_fk` FOREIGN KEY (`task_id`) REFERENCES `tasks`(`id`) ON DELETE CASCADE,
	CONSTRAINT `fk_task_actors_actor_id_actors_id_fk` FOREIGN KEY (`actor_id`) REFERENCES `actors`(`id`)
);
--> statement-breakpoint
CREATE TABLE `task_suggestions` (
	`url` text PRIMARY KEY,
	`integration_id` text NOT NULL,
	`title` text NOT NULL,
	`ignored` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `task_tags` (
	`task_id` integer NOT NULL,
	`tag_id` integer NOT NULL,
	CONSTRAINT `task_tags_pk` PRIMARY KEY(`task_id`, `tag_id`),
	CONSTRAINT `fk_task_tags_task_id_tasks_id_fk` FOREIGN KEY (`task_id`) REFERENCES `tasks`(`id`) ON DELETE CASCADE,
	CONSTRAINT `fk_task_tags_tag_id_tags_id_fk` FOREIGN KEY (`tag_id`) REFERENCES `tags`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE `tasks` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`title` text NOT NULL,
	`description` text,
	`status` text NOT NULL,
	`project_id` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`archived_at` integer,
	CONSTRAINT `fk_tasks_project_id_projects_id_fk` FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`),
	CONSTRAINT "tasks_status_check" CHECK("status" in ('TODO', 'IN_PROGRESS', 'WAITING', 'DONE', 'CANCELED'))
);
--> statement-breakpoint
CREATE INDEX `subtasks_task_id_index` ON `subtasks` (`task_id`);--> statement-breakpoint
CREATE INDEX `tasks_status_index` ON `tasks` (`status`);--> statement-breakpoint
CREATE INDEX `tasks_archived_at_updated_at_index` ON `tasks` (`archived_at`,`updated_at`);--> statement-breakpoint
INSERT INTO `actors`(`id`, `tool`, `created_at`) VALUES ('client', 'client', unixepoch() * 1000);