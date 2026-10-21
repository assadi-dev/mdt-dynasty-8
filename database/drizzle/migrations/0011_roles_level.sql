ALTER TABLE "roles" RENAME COLUMN "rank" TO "level";--> statement-breakpoint
DROP INDEX "roles_rank_active_idx";--> statement-breakpoint
CREATE UNIQUE INDEX "roles_level_active_idx" ON "roles" USING btree ("level") WHERE "roles"."deleted_at" is null;