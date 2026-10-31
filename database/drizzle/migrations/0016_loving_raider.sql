CREATE TYPE "public"."transaction_operator" AS ENUM('increase', 'decrease');--> statement-breakpoint
ALTER TABLE "transaction_types" ALTER COLUMN "value" SET DATA TYPE integer;--> statement-breakpoint
ALTER TABLE "transaction_types" ADD COLUMN "operator" "transaction_operator" DEFAULT 'increase' NOT NULL;