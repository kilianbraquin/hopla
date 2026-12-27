ALTER TABLE `tasks` ADD `parent_task_id` integer REFERENCES tasks(id) ON DELETE SET NULL;--> statement-breakpoint
CREATE INDEX `tasks_parent_task_id_index` ON `tasks` (`parent_task_id`);