CREATE TYPE "public"."sale_location_status" AS ENUM('ongoing', 'terminated', 'search', 'missing', 'deceased');--> statement-breakpoint
CREATE TABLE "sale_locations" (
	"id" text PRIMARY KEY NOT NULL,
	"client_id" text NOT NULL,
	"property_id" text NOT NULL,
	"seller_id" text NOT NULL,
	"transaction_type_id" text NOT NULL,
	"commercial_mode" "transaction_commercial_mode" NOT NULL,
	"status" "sale_location_status" DEFAULT 'ongoing' NOT NULL,
	"key_count" integer NOT NULL,
	"key_number" text NOT NULL,
	"invoice_number" text,
	"base_price" integer NOT NULL,
	"margin" jsonb NOT NULL,
	"taxes" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"total" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"deleted_at" timestamp,
	CONSTRAINT "sale_locations_key_count_check" CHECK ("sale_locations"."key_count" >= 1),
	CONSTRAINT "sale_locations_prices_check" CHECK ("sale_locations"."base_price" >= 0 and "sale_locations"."total" >= 0),
	CONSTRAINT "sale_locations_json_check" CHECK (jsonb_typeof("sale_locations"."margin") = 'object' and jsonb_typeof("sale_locations"."taxes") = 'array')
);
--> statement-breakpoint
ALTER TABLE "sale_locations" ADD CONSTRAINT "sale_locations_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sale_locations" ADD CONSTRAINT "sale_locations_property_id_properties_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sale_locations" ADD CONSTRAINT "sale_locations_seller_id_employees_id_fk" FOREIGN KEY ("seller_id") REFERENCES "public"."employees"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sale_locations" ADD CONSTRAINT "sale_locations_transaction_type_id_transaction_types_id_fk" FOREIGN KEY ("transaction_type_id") REFERENCES "public"."transaction_types"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "sale_locations_client_idx" ON "sale_locations" USING btree ("client_id");--> statement-breakpoint
CREATE INDEX "sale_locations_property_idx" ON "sale_locations" USING btree ("property_id");--> statement-breakpoint
CREATE INDEX "sale_locations_seller_idx" ON "sale_locations" USING btree ("seller_id");--> statement-breakpoint
CREATE INDEX "sale_locations_transaction_type_idx" ON "sale_locations" USING btree ("transaction_type_id");--> statement-breakpoint
CREATE INDEX "sale_locations_status_idx" ON "sale_locations" USING btree ("status");--> statement-breakpoint
CREATE INDEX "sale_locations_created_at_idx" ON "sale_locations" USING btree ("created_at");