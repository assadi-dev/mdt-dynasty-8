CREATE TABLE "property_categories" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"deleted_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "property_types" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"position" integer NOT NULL,
	"is_visible" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"deleted_at" timestamp
);
--> statement-breakpoint
CREATE UNIQUE INDEX "property_categories_name_active_idx" ON "property_categories" USING btree (lower("name")) WHERE "property_categories"."deleted_at" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "property_types_name_active_idx" ON "property_types" USING btree (lower("name")) WHERE "property_types"."deleted_at" is null;