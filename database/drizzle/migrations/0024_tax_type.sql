CREATE TYPE "public"."tax_type" AS ENUM('fixed', 'percent');--> statement-breakpoint
ALTER TABLE "taxes" ADD COLUMN "type" "tax_type" DEFAULT 'percent' NOT NULL;