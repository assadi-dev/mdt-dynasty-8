CREATE TABLE "featured_properties" (
	"property_id" text PRIMARY KEY NOT NULL,
	"position" integer NOT NULL,
	CONSTRAINT "featured_properties_position_unique" UNIQUE("position"),
	CONSTRAINT "featured_properties_position_check" CHECK ("featured_properties"."position" between 1 and 5)
);
--> statement-breakpoint
ALTER TABLE "featured_properties" ADD CONSTRAINT "featured_properties_property_id_properties_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE cascade ON UPDATE no action;