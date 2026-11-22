ALTER TABLE "audit_logs" RENAME COLUMN "actor_id" TO "author_id";--> statement-breakpoint
ALTER TABLE "audit_logs" DROP CONSTRAINT "audit_logs_actor_id_employees_id_fk";
--> statement-breakpoint
DROP INDEX "audit_logs_actor_created_idx";--> statement-breakpoint
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_author_id_employees_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."employees"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "audit_logs_author_created_idx" ON "audit_logs" USING btree ("author_id","created_at");