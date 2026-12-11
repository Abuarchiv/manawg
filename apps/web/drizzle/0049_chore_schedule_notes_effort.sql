ALTER TABLE "chores" ADD COLUMN "schedule_mode" varchar(10) DEFAULT 'floating' NOT NULL;--> statement-breakpoint
ALTER TABLE "chores" ADD COLUMN "notes" text;--> statement-breakpoint
ALTER TABLE "chores" ADD COLUMN "effort" smallint DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "chores" ADD CONSTRAINT "chores_schedule_mode_check" CHECK ("chores"."schedule_mode" in ('floating', 'fixed'));--> statement-breakpoint
ALTER TABLE "chores" ADD CONSTRAINT "chores_effort_check" CHECK ("chores"."effort" >= 1 and "chores"."effort" <= 3);--> statement-breakpoint
ALTER TABLE "chores" ADD CONSTRAINT "chores_notes_length_check" CHECK ("chores"."notes" is null or char_length("chores"."notes") <= 300);