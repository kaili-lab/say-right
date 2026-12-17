ALTER TABLE `review_logs` ADD `request_id` text;--> statement-breakpoint
CREATE UNIQUE INDEX `uq_review_logs_request_id` ON `review_logs` (`request_id`);