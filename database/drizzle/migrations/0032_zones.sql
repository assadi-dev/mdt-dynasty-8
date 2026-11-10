CREATE TABLE "employee_zones" (
	"employee_id" text NOT NULL,
	"zone_id" text NOT NULL,
	CONSTRAINT "employee_zones_employee_id_zone_id_pk" PRIMARY KEY("employee_id","zone_id")
);
--> statement-breakpoint
CREATE TABLE "zones" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"deleted_at" timestamp
);
--> statement-breakpoint
ALTER TABLE "transaction_types" ADD COLUMN "zone_id" text;--> statement-breakpoint
ALTER TABLE "employee_zones" ADD CONSTRAINT "employee_zones_employee_id_employees_id_fk" FOREIGN KEY ("employee_id") REFERENCES "public"."employees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "employee_zones" ADD CONSTRAINT "employee_zones_zone_id_zones_id_fk" FOREIGN KEY ("zone_id") REFERENCES "public"."zones"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "employee_zones_zone_id_idx" ON "employee_zones" USING btree ("zone_id");--> statement-breakpoint
CREATE UNIQUE INDEX "zones_name_active_idx" ON "zones" USING btree (lower("name")) WHERE "zones"."deleted_at" is null;--> statement-breakpoint
ALTER TABLE "transaction_types" ADD CONSTRAINT "transaction_types_zone_id_zones_id_fk" FOREIGN KEY ("zone_id") REFERENCES "public"."zones"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "transaction_types_zone_id_idx" ON "transaction_types" USING btree ("zone_id");