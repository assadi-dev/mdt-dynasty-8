ALTER TABLE "properties" DROP CONSTRAINT "properties_cover_media_id_medias_id_fk";
--> statement-breakpoint
ALTER TABLE "property_photos" ADD COLUMN "is_cover" boolean DEFAULT false NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "property_photos_cover_idx" ON "property_photos" USING btree ("property_id") WHERE "property_photos"."is_cover" and "property_photos"."deleted_at" is null;--> statement-breakpoint
ALTER TABLE "properties" DROP COLUMN "cover_media_id";--> statement-breakpoint
ALTER TABLE "property_photos" ADD CONSTRAINT "property_photos_cover_active_check" CHECK (not "property_photos"."is_cover" or "property_photos"."deleted_at" is null);