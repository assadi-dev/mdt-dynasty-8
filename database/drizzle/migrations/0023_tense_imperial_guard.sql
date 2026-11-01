ALTER TYPE "public"."sale_location_status" RENAME TO "transaction_status";--> statement-breakpoint
DROP VIEW "public"."clients_with_counts";--> statement-breakpoint
ALTER TABLE "sale_location_stats" RENAME TO "transaction_stats";--> statement-breakpoint
ALTER TABLE "sale_locations" RENAME TO "transactions";--> statement-breakpoint
ALTER TABLE "transaction_stats" RENAME COLUMN "sale_location_id" TO "transaction_id";--> statement-breakpoint
ALTER TABLE "transaction_stats" DROP CONSTRAINT "sale_location_stats_prices_check";--> statement-breakpoint
ALTER TABLE "transaction_stats" DROP CONSTRAINT "sale_location_stats_elapsed_days_check";--> statement-breakpoint
ALTER TABLE "transaction_stats" DROP CONSTRAINT "sale_location_stats_period_check";--> statement-breakpoint
ALTER TABLE "transaction_stats" DROP CONSTRAINT "sale_location_stats_accumulated_check";--> statement-breakpoint
ALTER TABLE "transactions" DROP CONSTRAINT "sale_locations_key_count_check";--> statement-breakpoint
ALTER TABLE "transactions" DROP CONSTRAINT "sale_locations_prices_check";--> statement-breakpoint
ALTER TABLE "transactions" DROP CONSTRAINT "sale_locations_json_check";--> statement-breakpoint
ALTER TABLE "transaction_stats" DROP CONSTRAINT "sale_location_stats_sale_location_id_sale_locations_id_fk";
--> statement-breakpoint
ALTER TABLE "transaction_stats" DROP CONSTRAINT "sale_location_stats_transaction_type_id_transaction_types_id_fk";
--> statement-breakpoint
ALTER TABLE "transaction_stats" DROP CONSTRAINT "sale_location_stats_seller_id_employees_id_fk";
--> statement-breakpoint
ALTER TABLE "transaction_stats" DROP CONSTRAINT "sale_location_stats_client_id_clients_id_fk";
--> statement-breakpoint
ALTER TABLE "transaction_stats" DROP CONSTRAINT "sale_location_stats_property_id_properties_id_fk";
--> statement-breakpoint
ALTER TABLE "transactions" DROP CONSTRAINT "sale_locations_client_id_clients_id_fk";
--> statement-breakpoint
ALTER TABLE "transactions" DROP CONSTRAINT "sale_locations_property_id_properties_id_fk";
--> statement-breakpoint
ALTER TABLE "transactions" DROP CONSTRAINT "sale_locations_seller_id_employees_id_fk";
--> statement-breakpoint
ALTER TABLE "transactions" DROP CONSTRAINT "sale_locations_transaction_type_id_transaction_types_id_fk";
--> statement-breakpoint
DROP INDEX "sale_location_stats_running_idx";--> statement-breakpoint
DROP INDEX "sale_location_stats_started_at_idx";--> statement-breakpoint
DROP INDEX "sale_location_stats_transaction_type_idx";--> statement-breakpoint
DROP INDEX "sale_location_stats_seller_idx";--> statement-breakpoint
DROP INDEX "sale_locations_client_idx";--> statement-breakpoint
DROP INDEX "sale_locations_property_idx";--> statement-breakpoint
DROP INDEX "sale_locations_seller_idx";--> statement-breakpoint
DROP INDEX "sale_locations_transaction_type_idx";--> statement-breakpoint
DROP INDEX "sale_locations_status_idx";--> statement-breakpoint
DROP INDEX "sale_locations_created_at_idx";--> statement-breakpoint
ALTER TABLE "transaction_stats" ADD CONSTRAINT "transaction_stats_transaction_id_transactions_id_fk" FOREIGN KEY ("transaction_id") REFERENCES "public"."transactions"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transaction_stats" ADD CONSTRAINT "transaction_stats_transaction_type_id_transaction_types_id_fk" FOREIGN KEY ("transaction_type_id") REFERENCES "public"."transaction_types"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transaction_stats" ADD CONSTRAINT "transaction_stats_seller_id_employees_id_fk" FOREIGN KEY ("seller_id") REFERENCES "public"."employees"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transaction_stats" ADD CONSTRAINT "transaction_stats_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transaction_stats" ADD CONSTRAINT "transaction_stats_property_id_properties_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_property_id_properties_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_seller_id_employees_id_fk" FOREIGN KEY ("seller_id") REFERENCES "public"."employees"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_transaction_type_id_transaction_types_id_fk" FOREIGN KEY ("transaction_type_id") REFERENCES "public"."transaction_types"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "transaction_stats_running_idx" ON "transaction_stats" USING btree ("transaction_id") WHERE "transaction_stats"."ended_at" is null;--> statement-breakpoint
CREATE INDEX "transaction_stats_started_at_idx" ON "transaction_stats" USING btree ("started_at");--> statement-breakpoint
CREATE INDEX "transaction_stats_transaction_type_idx" ON "transaction_stats" USING btree ("transaction_type_id");--> statement-breakpoint
CREATE INDEX "transaction_stats_seller_idx" ON "transaction_stats" USING btree ("seller_id");--> statement-breakpoint
CREATE INDEX "transactions_client_idx" ON "transactions" USING btree ("client_id");--> statement-breakpoint
CREATE INDEX "transactions_property_idx" ON "transactions" USING btree ("property_id");--> statement-breakpoint
CREATE INDEX "transactions_seller_idx" ON "transactions" USING btree ("seller_id");--> statement-breakpoint
CREATE INDEX "transactions_transaction_type_idx" ON "transactions" USING btree ("transaction_type_id");--> statement-breakpoint
CREATE INDEX "transactions_status_idx" ON "transactions" USING btree ("status");--> statement-breakpoint
CREATE INDEX "transactions_created_at_idx" ON "transactions" USING btree ("created_at");--> statement-breakpoint
ALTER TABLE "transaction_stats" ADD CONSTRAINT "transaction_stats_prices_check" CHECK ("transaction_stats"."base_price" >= 0 and "transaction_stats"."total" >= 0);--> statement-breakpoint
ALTER TABLE "transaction_stats" ADD CONSTRAINT "transaction_stats_elapsed_days_check" CHECK ("transaction_stats"."elapsed_days" >= 0);--> statement-breakpoint
ALTER TABLE "transaction_stats" ADD CONSTRAINT "transaction_stats_period_check" CHECK ("transaction_stats"."ended_at" is null or "transaction_stats"."ended_at" >= "transaction_stats"."started_at");--> statement-breakpoint
ALTER TABLE "transaction_stats" ADD CONSTRAINT "transaction_stats_accumulated_check" CHECK (("transaction_stats"."commercial_mode" = 'rental') = ("transaction_stats"."accumulated_total" is not null) and ("transaction_stats"."accumulated_total" is null or "transaction_stats"."accumulated_total" >= 0));--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_key_count_check" CHECK ("transactions"."key_count" >= 1);--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_prices_check" CHECK ("transactions"."base_price" >= 0 and "transactions"."total" >= 0);--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_json_check" CHECK (jsonb_typeof("transactions"."margin") = 'object' and jsonb_typeof("transactions"."taxes") = 'array');--> statement-breakpoint
CREATE VIEW "public"."clients_with_counts" AS (select "clients"."id", "clients"."first_name", "clients"."last_name", "clients"."phone", "clients"."gender", "clients"."is_dead", coalesce("total", 0)::int as "contract_count", 0 as "document_count", "clients"."created_at", "clients"."updated_at" from "clients" left join (select "client_id", count(*) as "total" from "transactions" where "transactions"."deleted_at" is null group by "transactions"."client_id") "contracts" on "contracts"."client_id" = "clients"."id" where "clients"."deleted_at" is null);