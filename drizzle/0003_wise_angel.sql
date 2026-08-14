CREATE TABLE `comment_interactions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` integer NOT NULL,
	`comment_id` integer NOT NULL,
	`kind` text NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`comment_id`) REFERENCES `comments`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `comment_interactions_user_comment_kind_idx` ON `comment_interactions` (`user_id`,`comment_id`,`kind`);--> statement-breakpoint
CREATE TABLE `dream_media` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`dream_id` integer NOT NULL,
	`user_id` integer NOT NULL,
	`type` text NOT NULL,
	`url` text,
	`thumbnail_url` text,
	`status` text DEFAULT 'queued' NOT NULL,
	`prompt` text,
	`style` text,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`error` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`dream_id`) REFERENCES `dreams`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
