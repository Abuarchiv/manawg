ALTER TABLE "recurring_expenses" ADD COLUMN "paused_reason" text;--> statement-breakpoint
-- Templates the cron paused before this column existed keep resuming as auto-paused: the audit
-- event the cron wrote with the pause marks them. Every other paused row counts as a member's pause.
UPDATE "recurring_expenses" AS r SET "paused_reason" = 'auto'
WHERE r."paused_at" IS NOT NULL
	AND EXISTS (
		SELECT 1 FROM "audit_events" AS a
		WHERE a."entity_type" = 'recurring_expense'
			AND a."entity_id" = r."id"::text
			AND a."event_type" = 'recurring.auto_paused'
			AND a."created_at" >= r."paused_at" - interval '1 minute'
	);
