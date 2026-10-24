CREATE TABLE "taxes" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"value" integer NOT NULL,
	"description" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"deleted_at" timestamp
);
--> statement-breakpoint
CREATE UNIQUE INDEX "taxes_name_active_idx" ON "taxes" USING btree (lower("name")) WHERE "taxes"."deleted_at" is null;