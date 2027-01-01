-- The name of the dropped constraint is not quoted: SQLite 3.53.0 finds no constraint by a quoted name.
ALTER TABLE `tasks` DROP CONSTRAINT tasks_status_check;--> statement-breakpoint
ALTER TABLE `tasks` ADD CONSTRAINT "tasks_status_check" CHECK("status" in ('BACKLOG', 'NEXT', 'WAITING', 'IN_PROGRESS', 'DONE', 'CANCELED'));--> statement-breakpoint
-- A subtask that waits was in progress until now: whoever lists the ones in progress keeps listing it.
UPDATE `settings` SET `value` = json_insert(`value`, '$[#]', 'WAITING') WHERE `key` = 'listedSubtaskStatuses' AND `value` LIKE '%"IN_PROGRESS"%';
