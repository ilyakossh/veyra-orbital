CREATE TYPE "public"."cabin" AS ENUM('meridian', 'aurora', 'solstice');--> statement-breakpoint
CREATE TYPE "public"."reservation_status" AS ENUM('held', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."tier" AS ENUM('horizon', 'zenith', 'apogee');--> statement-breakpoint
CREATE TABLE "missions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"launch_date" date NOT NULL,
	"return_date" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "missions_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "reservations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reference" text NOT NULL,
	"mission_id" uuid NOT NULL,
	"tier" "tier" NOT NULL,
	"cabin" "cabin" NOT NULL,
	"guests" integer NOT NULL,
	"total_eur" integer NOT NULL,
	"deposit_eur" integer NOT NULL,
	"first_name" text NOT NULL,
	"last_name" text NOT NULL,
	"email" text NOT NULL,
	"phone" text NOT NULL,
	"date_of_birth" date NOT NULL,
	"nationality" text NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"status" "reservation_status" DEFAULT 'held' NOT NULL,
	"idempotency_key" text NOT NULL,
	"request_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reservations_reference_unique" UNIQUE("reference"),
	CONSTRAINT "reservations_guests_ck" CHECK ("reservations"."guests" between 1 and 4),
	CONSTRAINT "reservations_total_ck" CHECK ("reservations"."total_eur" > 0 and "reservations"."deposit_eur" > 0)
);
--> statement-breakpoint
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_mission_id_missions_id_fk" FOREIGN KEY ("mission_id") REFERENCES "public"."missions"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "reservations_idempotency_key_uq" ON "reservations" USING btree ("idempotency_key");--> statement-breakpoint
CREATE UNIQUE INDEX "reservations_mission_email_active_uq" ON "reservations" USING btree ("mission_id","email") WHERE "reservations"."status" = 'held';--> statement-breakpoint
CREATE INDEX "reservations_mission_cabin_idx" ON "reservations" USING btree ("mission_id","cabin");