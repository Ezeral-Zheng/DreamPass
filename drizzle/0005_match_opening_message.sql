ALTER TABLE `matches` ADD `initiated_by` integer REFERENCES `users`(`id`);
--> statement-breakpoint
ALTER TABLE `matches` ADD `initiated_at` text;
--> statement-breakpoint
ALTER TABLE `messages` ADD `message_type` text DEFAULT 'chat' NOT NULL;
