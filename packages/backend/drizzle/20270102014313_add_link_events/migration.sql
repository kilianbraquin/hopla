CREATE TABLE `followed_links` (
	`link_id` integer PRIMARY KEY,
	`followed_since` integer NOT NULL,
	`last_read_position` text,
	CONSTRAINT `fk_followed_links_link_id_links_id_fk` FOREIGN KEY (`link_id`) REFERENCES `links`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE `link_events` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`link_id` integer NOT NULL,
	`external_id` text NOT NULL,
	`event` text NOT NULL,
	`author_name` text,
	`is_author_bot` integer NOT NULL,
	`occurred_at` integer NOT NULL,
	`seen` integer DEFAULT false NOT NULL,
	CONSTRAINT `fk_link_events_link_id_followed_links_link_id_fk` FOREIGN KEY (`link_id`) REFERENCES `followed_links`(`link_id`) ON DELETE CASCADE,
	CONSTRAINT `link_events_link_id_external_id_unique` UNIQUE(`link_id`,`external_id`)
);
