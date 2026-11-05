CREATE TABLE "gallery_categories" (
	"category_id" text PRIMARY KEY NOT NULL,
	"position" integer NOT NULL,
	"is_visible" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "property_galleries" (
	"category_id" text NOT NULL,
	"property_id" text NOT NULL,
	"position" integer NOT NULL,
	CONSTRAINT "property_galleries_category_id_property_id_pk" PRIMARY KEY("category_id","property_id"),
	CONSTRAINT "property_galleries_category_position_unique" UNIQUE("category_id","position")
);
--> statement-breakpoint
ALTER TABLE "gallery_categories" ADD CONSTRAINT "gallery_categories_category_id_property_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."property_categories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "property_galleries" ADD CONSTRAINT "property_galleries_category_id_gallery_categories_category_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."gallery_categories"("category_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "property_galleries" ADD CONSTRAINT "property_galleries_property_id_properties_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "property_galleries_property_idx" ON "property_galleries" USING btree ("property_id");