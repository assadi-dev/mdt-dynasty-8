ALTER TABLE "transaction_types" ADD COLUMN "zone_id" text;--> statement-breakpoint
ALTER TABLE "transaction_types" ADD CONSTRAINT "transaction_types_zone_id_zones_id_fk" FOREIGN KEY ("zone_id") REFERENCES "public"."zones"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "transaction_types_zone_id_idx" ON "transaction_types" USING btree ("zone_id");