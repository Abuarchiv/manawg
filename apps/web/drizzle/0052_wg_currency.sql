ALTER TABLE "recurring_expenses" ADD COLUMN "currency" text DEFAULT 'EUR' NOT NULL;--> statement-breakpoint
ALTER TABLE "wgs" ADD COLUMN "currency" text DEFAULT 'EUR' NOT NULL;--> statement-breakpoint
ALTER TABLE "recurring_expenses" ADD CONSTRAINT "recurring_expenses_currency_check" CHECK ("recurring_expenses"."currency" ~ '^[A-Z]{3}$');--> statement-breakpoint
ALTER TABLE "wgs" ADD CONSTRAINT "wgs_currency_check" CHECK ("wgs"."currency" ~ '^[A-Z]{3}$');