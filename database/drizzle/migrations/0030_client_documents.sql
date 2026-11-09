CREATE TABLE "client_documents" (
	"id" text PRIMARY KEY NOT NULL,
	"client_id" text NOT NULL,
	"media_id" text NOT NULL,
	"title" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"deleted_at" timestamp,
	CONSTRAINT "client_documents_media_id_unique" UNIQUE("media_id")
);
--> statement-breakpoint
DROP VIEW "public"."clients_with_counts";--> statement-breakpoint
ALTER TABLE "client_documents" ADD CONSTRAINT "client_documents_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "client_documents" ADD CONSTRAINT "client_documents_media_id_medias_id_fk" FOREIGN KEY ("media_id") REFERENCES "public"."medias"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "client_documents_client_idx" ON "client_documents" USING btree ("client_id","created_at");--> statement-breakpoint
CREATE VIEW "public"."clients_with_counts" AS (select "clients"."id", "clients"."first_name", "clients"."last_name", "clients"."phone", "clients"."gender", "clients"."is_dead", coalesce("contract_total", 0)::int as "contract_count", coalesce("document_total", 0)::int as "document_count", "clients"."created_at", "clients"."updated_at" from "clients" left join (select "client_id", count(*) as "contract_total" from "transactions" where "transactions"."deleted_at" is null group by "transactions"."client_id") "contracts" on "contracts"."client_id" = "clients"."id" left join (select "client_id", count(*) as "document_total" from "client_documents" where "client_documents"."deleted_at" is null group by "client_documents"."client_id") "documents" on "documents"."client_id" = "clients"."id" where "clients"."deleted_at" is null);