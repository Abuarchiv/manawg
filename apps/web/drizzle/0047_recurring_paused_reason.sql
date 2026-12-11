ALTER TABLE "recurring_expenses" ADD COLUMN "paused_reason" text;--> statement-breakpoint
-- Templates the cron paused before this column existed keep resuming as auto-paused: the audit
-- event the cron wrote with the pause marks them. Every other paused row counts as a member's pause.
-- The latest pause event decides: a member who resumed an auto-paused template and paused it again
-- within the minute wrote a newer recurring.paused event, so the older auto event must not match.
UPDATE "recurring_expenses" AS r SET "paused_reason" = 'auto'
WHERE r."paused_at" IS NOT NULL
	AND (
		SELECT a."event_type" FROM "audit_events" AS a
		WHERE a."entity_type" = 'recurring_expense'
			AND a."entity_id" = r."id"::text
			AND a."event_type" IN ('recurring.auto_paused', 'recurring.paused')
			AND a."created_at" >= r."paused_at" - interval '1 minute'
		ORDER BY a."created_at" DESC
		LIMIT 1
	) = 'recurring.auto_paused';
