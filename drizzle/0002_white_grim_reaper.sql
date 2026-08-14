ALTER TABLE `comments` ADD `status` text DEFAULT 'active' NOT NULL;--> statement-breakpoint
ALTER TABLE `dreams` ADD `base_likes` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `dreams` ADD `base_saves` integer DEFAULT 0 NOT NULL;