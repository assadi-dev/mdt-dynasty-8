ALTER TABLE "transactions" ALTER COLUMN "status" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "transactions" ALTER COLUMN "status" SET DEFAULT 'ongoing'::text;--> statement-breakpoint
DROP TYPE "public"."transaction_status";--> statement-breakpoint
CREATE TYPE "public"."transaction_status" AS ENUM('ongoing', 'terminated', 'investigation', 'missing', 'deceased');--> statement-breakpoint
ALTER TABLE "transactions" ALTER COLUMN "status" SET DEFAULT 'ongoing'::"public"."transaction_status";--> statement-breakpoint
ALTER TABLE "transactions" ALTER COLUMN "status" SET DATA TYPE "public"."transaction_status" USING "status"::"public"."transaction_status";