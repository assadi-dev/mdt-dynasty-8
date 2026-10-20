CREATE TABLE "transaction_types" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"value" double precision NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"deleted_at" timestamp
);
--> statement-breakpoint
CREATE UNIQUE INDEX "transaction_types_name_active_idx" ON "transaction_types" USING btree (lower("name")) WHERE "transaction_types"."deleted_at" is null;