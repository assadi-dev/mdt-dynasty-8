CREATE TYPE "public"."property_chest_type" AS ENUM('none', 'onRequest', 'chest');--> statement-breakpoint
CREATE TYPE "public"."property_commercial_mode" AS ENUM('rental', 'sale', 'both');--> statement-breakpoint
CREATE TABLE "properties" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"type_id" text NOT NULL,
	"category_id" text NOT NULL,
	"tagline" varchar(50) NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"is_furnished" boolean DEFAULT false NOT NULL,
	"chest_type" "property_chest_type" DEFAULT 'none' NOT NULL,
	"chest_capacity" integer DEFAULT 0 NOT NULL,
	"address" text NOT NULL,
	"map_view" jsonb,
	"commercial_mode" "property_commercial_mode" DEFAULT 'both' NOT NULL,
	"rental_price" integer DEFAULT 0 NOT NULL,
	"sale_price" integer DEFAULT 0 NOT NULL,
	"is_online" boolean DEFAULT true NOT NULL,
	"is_available" boolean DEFAULT true NOT NULL,
	"cover_media_id" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"deleted_at" timestamp,
	CONSTRAINT "properties_chest_capacity_check" CHECK (("properties"."chest_type" = 'chest' and "properties"."chest_capacity" > 0) or ("properties"."chest_type" <> 'chest' and "properties"."chest_capacity" = 0)),
	CONSTRAINT "properties_commercial_prices_check" CHECK (("properties"."commercial_mode" = 'rental' and "properties"."rental_price" > 0 and "properties"."sale_price" = 0) or ("properties"."commercial_mode" = 'sale' and "properties"."sale_price" > 0 and "properties"."rental_price" = 0) or ("properties"."commercial_mode" = 'both' and "properties"."rental_price" > 0 and "properties"."sale_price" > 0))
);
--> statement-breakpoint
CREATE TABLE "property_photos" (
	"id" text PRIMARY KEY NOT NULL,
	"property_id" text NOT NULL,
	"media_id" text NOT NULL,
	"position" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"deleted_at" timestamp
);
--> statement-breakpoint
ALTER TABLE "properties" ADD CONSTRAINT "properties_type_id_property_types_id_fk" FOREIGN KEY ("type_id") REFERENCES "public"."property_types"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "properties" ADD CONSTRAINT "properties_category_id_property_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."property_categories"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "properties" ADD CONSTRAINT "properties_cover_media_id_medias_id_fk" FOREIGN KEY ("cover_media_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "property_photos" ADD CONSTRAINT "property_photos_property_id_properties_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "property_photos" ADD CONSTRAINT "property_photos_media_id_medias_id_fk" FOREIGN KEY ("media_id") REFERENCES "public"."medias"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "properties_type_idx" ON "properties" USING btree ("type_id");--> statement-breakpoint
CREATE INDEX "properties_category_idx" ON "properties" USING btree ("category_id");--> statement-breakpoint
CREATE UNIQUE INDEX "property_photos_active_idx" ON "property_photos" USING btree ("property_id","media_id") WHERE "property_photos"."deleted_at" is null;--> statement-breakpoint
CREATE INDEX "property_photos_order_idx" ON "property_photos" USING btree ("property_id","position");