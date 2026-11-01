CREATE TABLE "sale_location_stats" (
	"sale_location_id" text PRIMARY KEY NOT NULL,
	"base_price" integer NOT NULL,
	"total" integer NOT NULL,
	"commercial_mode" "transaction_commercial_mode" NOT NULL,
	"transaction_type_id" text NOT NULL,
	"seller_id" text NOT NULL,
	"client_id" text NOT NULL,
	"property_id" text NOT NULL,
	"started_at" timestamp NOT NULL,
	"ended_at" timestamp,
	"elapsed_days" integer DEFAULT 0 NOT NULL,
	"accumulated_total" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "sale_location_stats_prices_check" CHECK ("sale_location_stats"."base_price" >= 0 and "sale_location_stats"."total" >= 0),
	CONSTRAINT "sale_location_stats_elapsed_days_check" CHECK ("sale_location_stats"."elapsed_days" >= 0),
	CONSTRAINT "sale_location_stats_period_check" CHECK ("sale_location_stats"."ended_at" is null or "sale_location_stats"."ended_at" >= "sale_location_stats"."started_at"),
	CONSTRAINT "sale_location_stats_accumulated_check" CHECK (("sale_location_stats"."commercial_mode" = 'rental') = ("sale_location_stats"."accumulated_total" is not null) and ("sale_location_stats"."accumulated_total" is null or "sale_location_stats"."accumulated_total" >= 0))
);
--> statement-breakpoint
ALTER TABLE "sale_location_stats" ADD CONSTRAINT "sale_location_stats_sale_location_id_sale_locations_id_fk" FOREIGN KEY ("sale_location_id") REFERENCES "public"."sale_locations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sale_location_stats" ADD CONSTRAINT "sale_location_stats_transaction_type_id_transaction_types_id_fk" FOREIGN KEY ("transaction_type_id") REFERENCES "public"."transaction_types"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sale_location_stats" ADD CONSTRAINT "sale_location_stats_seller_id_employees_id_fk" FOREIGN KEY ("seller_id") REFERENCES "public"."employees"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sale_location_stats" ADD CONSTRAINT "sale_location_stats_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sale_location_stats" ADD CONSTRAINT "sale_location_stats_property_id_properties_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "sale_location_stats_running_idx" ON "sale_location_stats" USING btree ("sale_location_id") WHERE "sale_location_stats"."ended_at" is null;--> statement-breakpoint
CREATE INDEX "sale_location_stats_started_at_idx" ON "sale_location_stats" USING btree ("started_at");--> statement-breakpoint
CREATE INDEX "sale_location_stats_transaction_type_idx" ON "sale_location_stats" USING btree ("transaction_type_id");--> statement-breakpoint
CREATE INDEX "sale_location_stats_seller_idx" ON "sale_location_stats" USING btree ("seller_id");