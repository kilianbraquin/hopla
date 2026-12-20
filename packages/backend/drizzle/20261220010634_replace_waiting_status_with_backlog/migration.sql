UPDATE `tasks` SET `status` = 'IN_PROGRESS' WHERE `status` = 'WAITING';--> statement-breakpoint
CREATE TABLE `__new_tasks` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`title` text NOT NULL,
	`description` text,
	`status` text NOT NULL,
	`project_id` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`archived_at` integer,
	CONSTRAINT `fk_tasks_project_id_projects_id_fk` FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`),
	CONSTRAINT "tasks_status_check" CHECK("status" in ('BACKLOG', 'TODO', 'IN_PROGRESS', 'DONE', 'CANCELED'))
);
--> statement-breakpoint
-- The id of a deleted task is never given to another task: the new table takes the sequence of the old one before the rows are copied, as the copy alone would leave it at the highest id that remains.
INSERT INTO `sqlite_sequence`(`name`, `seq`) SELECT '__new_tasks', `seq` FROM `sqlite_sequence` WHERE `name` = 'tasks';--> statement-breakpoint
INSERT INTO `__new_tasks`(`id`, `title`, `description`, `status`, `project_id`, `created_at`, `updated_at`, `archived_at`) SELECT `id`, `title`, `description`, `status`, `project_id`, `created_at`, `updated_at`, `archived_at` FROM `tasks`;--> statement-breakpoint
-- Dropping `tasks` deletes the rows that cascade from it, as a migration runs in a transaction, where foreign keys cannot be turned off: they are kept aside, then written again.
CREATE TABLE `__kept_links` AS SELECT * FROM `links`;--> statement-breakpoint
CREATE TABLE `__kept_link_observations` AS SELECT * FROM `link_observations`;--> statement-breakpoint
CREATE TABLE `__kept_task_tags` AS SELECT * FROM `task_tags`;--> statement-breakpoint
CREATE TABLE `__kept_task_actors` AS SELECT * FROM `task_actors`;--> statement-breakpoint
DROP TABLE `tasks`;--> statement-breakpoint
ALTER TABLE `__new_tasks` RENAME TO `tasks`;--> statement-breakpoint
INSERT INTO `links` SELECT * FROM `__kept_links`;--> statement-breakpoint
INSERT INTO `link_observations` SELECT * FROM `__kept_link_observations`;--> statement-breakpoint
INSERT INTO `task_tags` SELECT * FROM `__kept_task_tags`;--> statement-breakpoint
INSERT INTO `task_actors` SELECT * FROM `__kept_task_actors`;--> statement-breakpoint
DROP TABLE `__kept_links`;--> statement-breakpoint
DROP TABLE `__kept_link_observations`;--> statement-breakpoint
DROP TABLE `__kept_task_tags`;--> statement-breakpoint
DROP TABLE `__kept_task_actors`;--> statement-breakpoint
CREATE INDEX `tasks_status_index` ON `tasks` (`status`);--> statement-breakpoint
CREATE INDEX `tasks_archived_at_updated_at_index` ON `tasks` (`archived_at`,`updated_at`);
