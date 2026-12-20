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
INSERT INTO `__new_tasks`(`id`, `title`, `description`, `status`, `project_id`, `created_at`, `updated_at`, `archived_at`) SELECT `id`, `title`, `description`, `status`, `project_id`, `created_at`, `updated_at`, `archived_at` FROM `tasks`;--> statement-breakpoint
-- The id of a deleted task is never given to another task: the new table takes the sequence of the old one, which the copy of the rows leaves at the highest id that remains.
DELETE FROM `sqlite_sequence` WHERE `name` = '__new_tasks';--> statement-breakpoint
INSERT INTO `sqlite_sequence`(`name`, `seq`) SELECT '__new_tasks', `seq` FROM `sqlite_sequence` WHERE `name` = 'tasks';--> statement-breakpoint
-- Dropping `tasks` deletes the rows that cascade from it, as a migration runs in a transaction, where foreign keys cannot be turned off: they are kept aside, then written again.
CREATE TABLE `__kept_links` AS SELECT * FROM `links`;--> statement-breakpoint
CREATE TABLE `__kept_link_observations` AS SELECT * FROM `link_observations`;--> statement-breakpoint
CREATE TABLE `__kept_task_tags` AS SELECT * FROM `task_tags`;--> statement-breakpoint
CREATE TABLE `__kept_task_actors` AS SELECT * FROM `task_actors`;--> statement-breakpoint
DROP TABLE `tasks`;--> statement-breakpoint
ALTER TABLE `__new_tasks` RENAME TO `tasks`;--> statement-breakpoint
INSERT INTO `links`(`id`, `task_id`, `url`) SELECT `id`, `task_id`, `url` FROM `__kept_links`;--> statement-breakpoint
INSERT INTO `link_observations`(`link_id`, `kind`, `value`, `seen_value`, `changed_at`) SELECT `link_id`, `kind`, `value`, `seen_value`, `changed_at` FROM `__kept_link_observations`;--> statement-breakpoint
INSERT INTO `task_tags`(`task_id`, `tag_id`) SELECT `task_id`, `tag_id` FROM `__kept_task_tags`;--> statement-breakpoint
INSERT INTO `task_actors`(`task_id`, `actor_id`, `has_changed_task`, `last_activity_at`) SELECT `task_id`, `actor_id`, `has_changed_task`, `last_activity_at` FROM `__kept_task_actors`;--> statement-breakpoint
DROP TABLE `__kept_links`;--> statement-breakpoint
DROP TABLE `__kept_link_observations`;--> statement-breakpoint
DROP TABLE `__kept_task_tags`;--> statement-breakpoint
DROP TABLE `__kept_task_actors`;--> statement-breakpoint
CREATE INDEX `tasks_status_index` ON `tasks` (`status`);--> statement-breakpoint
CREATE INDEX `tasks_archived_at_updated_at_index` ON `tasks` (`archived_at`,`updated_at`);
