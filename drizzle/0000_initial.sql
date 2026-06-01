CREATE TABLE `urls` (
  `id` text PRIMARY KEY NOT NULL,
  `original_url` text NOT NULL,
  `short_code` text NOT NULL,
  `clicks` integer DEFAULT 0 NOT NULL,
  `created_at` integer DEFAULT (unixepoch('subsec') * 1000) NOT NULL,
  `last_visited_at` integer
);
--> statement-breakpoint
CREATE UNIQUE INDEX `urls_short_code_idx` ON `urls` (`short_code`);
--> statement-breakpoint
CREATE INDEX `urls_created_at_idx` ON `urls` (`created_at`);
