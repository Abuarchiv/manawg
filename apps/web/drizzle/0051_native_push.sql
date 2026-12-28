ALTER TABLE "push_subscriptions" ALTER COLUMN "p256dh" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "push_subscriptions" ALTER COLUMN "auth_key" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "push_subscriptions" ADD COLUMN "transport" text DEFAULT 'web' NOT NULL;--> statement-breakpoint
ALTER TABLE "push_subscriptions" ADD CONSTRAINT "push_subscriptions_transport_check" CHECK ("push_subscriptions"."transport" in ('web', 'apns', 'fcm'));--> statement-breakpoint
ALTER TABLE "push_subscriptions" ADD CONSTRAINT "push_subscriptions_web_keys_check" CHECK ("push_subscriptions"."transport" <> 'web' or ("push_subscriptions"."p256dh" is not null and "push_subscriptions"."auth_key" is not null));