CREATE TABLE `user_preferences` (
	`user_id` integer PRIMARY KEY NOT NULL,
	`default_visibility` text DEFAULT 'private' NOT NULL,
	`allow_matching` integer DEFAULT true NOT NULL,
	`allow_stranger_replies` integer DEFAULT true NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
INSERT INTO `user_preferences` (`user_id`, `default_visibility`, `allow_matching`, `allow_stranger_replies`)
SELECT `id`, 'private', 1, 1 FROM `users`;
