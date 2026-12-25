CREATE TYPE "outbox_event_status" AS ENUM('pending', 'processing', 'processed', 'failed');--> statement-breakpoint
ALTER TYPE "outbound_status" ADD VALUE 'processing' BEFORE 'sent';--> statement-breakpoint
CREATE TABLE "oauth_login_codes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"user_id" uuid NOT NULL,
	"code_hash" text NOT NULL UNIQUE,
	"expires_at" timestamp with time zone NOT NULL,
	"used_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "outbox_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"event_type" varchar(100) NOT NULL,
	"routing_key" varchar(255) NOT NULL,
	"payload" jsonb DEFAULT '{}' NOT NULL,
	"status" "outbox_event_status" DEFAULT 'pending'::"outbox_event_status" NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"next_attempt_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_error" text,
	"processing_at" timestamp with time zone,
	"processed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "outbound_messages" ADD COLUMN "processing_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "auth_identities" ALTER COLUMN "provider" SET DATA TYPE text;--> statement-breakpoint
DROP TYPE "auth_provider";--> statement-breakpoint
CREATE TYPE "auth_provider" AS ENUM('google', 'meta', 'credentials');--> statement-breakpoint
ALTER TABLE "auth_identities" ALTER COLUMN "provider" SET DATA TYPE "auth_provider" USING "provider"::"auth_provider";--> statement-breakpoint
ALTER TABLE "auth_identities" ALTER COLUMN "provider_user_id" DROP NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "auth_identities_user_provider_uq" ON "auth_identities" ("user_id","provider");--> statement-breakpoint
CREATE INDEX "oauth_login_codes_user_idx" ON "oauth_login_codes" ("user_id");--> statement-breakpoint
CREATE INDEX "oauth_login_codes_expires_idx" ON "oauth_login_codes" ("expires_at");--> statement-breakpoint
CREATE INDEX "outbox_events_pending_idx" ON "outbox_events" ("next_attempt_at") WHERE "status" = 'pending';--> statement-breakpoint
CREATE INDEX "outbox_events_created_idx" ON "outbox_events" ("created_at");--> statement-breakpoint
ALTER TABLE "oauth_login_codes" ADD CONSTRAINT "oauth_login_codes_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "auth_identities" ADD CONSTRAINT "auth_identities_provider_user_id_chk" CHECK (("provider"::text = 'credentials') = ("provider_user_id" is null));